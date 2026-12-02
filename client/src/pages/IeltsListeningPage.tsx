import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, FileText, Music } from 'lucide-react';
import IeltsObjectiveRunner from '../components/IeltsObjectiveRunner';
import AudioPlayer from '../components/AudioPlayer';
import ErrorState from '../components/ErrorState';
import { SkeletonPage } from '../components/Skeleton';
import { api } from '../api';
import type { AttemptSummary, IeltsListeningPublic, IeltsPaperSummary } from '../types';
import IeltsTabs from '../components/IeltsTabs';
import { loadAudioLibrary, mediaSessionSupport, type AudioChoice } from '../lib/ieltsAudio';
import { invalidateAudioPaths } from '../lib/audioCache';
import { useAudioSource } from '../hooks/useAudioSource';

type ListeningTab = 'papers' | 'mock' | 'audio';

/**
 * 雅思听力：三个 Tab
 *
 * - **真题模考**（方案 B 页面镜像）：选书选套 → 原版页面 + 40 格答题卡 + 音频 → 提交出 band；
 * - **自编练习**：原来的 24 题文稿版，保留；
 * - **真题音频**：只有音频、不判分的精听入口。
 */
export default function IeltsListeningPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = useState<ListeningTab>(
    tabParam === 'mock' || tabParam === 'audio' ? tabParam : 'papers'
  );

  const [papers, setPapers] = useState<IeltsPaperSummary[] | null>(null);
  const [test, setTest] = useState<IeltsListeningPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [choices, setChoices] = useState<AudioChoice[] | null>(null);
  const [choiceKey, setChoiceKey] = useState<string>('');
  const [section, setSection] = useState(1);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [openBooks, setOpenBooks] = useState<number[]>([]);
  /* 本地文件损坏时 +1，让 useAudioSource 重新解析（从 cache 掉到 library / cdn） */
  const [audioNonce, setAudioNonce] = useState(0);
  const openedOnce = useRef(false);

  const selectTab = useCallback(
    (next: ListeningTab) => {
      setTab(next);
      const params = new URLSearchParams(searchParams);
      if (next === 'papers') params.delete('tab');
      else params.set('tab', next);
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [paperList, mockTest] = await Promise.all([
        api.get<{ papers: IeltsPaperSummary[] }>('/ielts/listening/papers'),
        api.get<{ test: IeltsListeningPublic }>('/ielts/listening'),
      ]);
      setPapers(paperList.papers);
      setTest(mockTest.test);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadAudioLibrary().then((list) => {
      setChoices(list);
      if (list.length > 0) setChoiceKey((prev) => prev || list[0].key);
    });
  }, []);

  /* 已做过的套次：列表里标出来，省得每次翻 72 行找"上次做到哪" */
  useEffect(() => {
    void api
      .get<{ attempts: AttemptSummary[] }>('/ielts/attempts?limit=50')
      .then((data) => setAttempts(data.attempts))
      .catch(() => setAttempts([]));
  }, []);

  /** 每套音频的「最好来源」：cache > import > cdn（用于册头上的标记） */
  const audioAvailability = useMemo(() => {
    const map = new Map<string, AudioChoice['availability']>();
    for (const item of choices ?? []) map.set(item.key, item.availability);
    return map;
  }, [choices]);

  /** 每套取最好的一次（band 优先，其次百分比），用于行尾显示 */
  const bestByPaper = useMemo(() => {
    const map = new Map<string, AttemptSummary>();
    for (const attempt of attempts) {
      const previous = map.get(attempt.paperId);
      const score = (item: AttemptSummary) => item.band ?? item.scorePercent;
      if (!previous || score(attempt) > score(previous)) map.set(attempt.paperId, attempt);
    }
    return map;
  }, [attempts]);

  /** 按册分组：72 套平铺没法用，先选册再选套 */
  const bookGroups = useMemo(() => {
    if (!papers) return [];
    const byBook = new Map<number, IeltsPaperSummary[]>();
    for (const paper of papers) {
      const list = byBook.get(paper.book) ?? [];
      list.push(paper);
      byBook.set(paper.book, list);
    }
    return [...byBook.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([book, list]) => {
        const sorted = [...list].sort((a, b) => a.test - b.test);
        /* 三档：本地就绪（缓存/导入） > 只能在线 > 没有音频。
           安装包不再带音频后，「有清单」不等于「能离线听」，必须分开说。 */
        const sources = sorted.map(
          (paper) => audioAvailability.get(`book-${paper.book}-test-${paper.test}`) ?? 'none'
        );
        const audioState = sources.some((item) => item === 'cache' || item === 'import')
          ? ('ready' as const)
          : sources.some((item) => item === 'cdn')
            ? ('online' as const)
            : ('none' as const);
        return {
          book,
          papers: sorted,
          audioState,
          done: sorted.filter((paper) => bestByPaper.has(paper.id)).length,
        };
      });
  }, [papers, audioAvailability, bestByPaper]);

  /* 首次拿到题库时展开第一册；之后用户自己开关，不再自动插手 */
  useEffect(() => {
    if (openedOnce.current || bookGroups.length === 0) return;
    openedOnce.current = true;
    setOpenBooks([bookGroups[0].book]);
  }, [bookGroups]);

  const toggleBook = useCallback((book: number) => {
    setOpenBooks((prev) => (prev.includes(book) ? prev.filter((item) => item !== book) : [...prev, book]));
  }, []);

  /* Hook 必须放在任何 early return 之前：tab 切换会改变渲染分支，
     放后面会触发「Rendered more hooks than during the previous render」直接白屏。 */
  const activeChoice = choices?.find((item) => item.key === choiceKey) ?? null;
  const activeSection = activeChoice?.sections.find((item) => item.section === section) ?? null;
  const audioSrc = useAudioSource(activeSection?.file ?? null, audioNonce);

  if (loading && !test) return <SkeletonPage cards={1} />;

  if (failed && !test) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <ErrorState
        kind={offline ? 'offline' : 'server'}
        title="听力题库没能加载"
        message={offline ? '当前没有网络，读不到听力题库。' : '读取听力题库时出错，可以重试。'}
        hint="真题与自编练习都需要读本地题库。"
        onRetry={() => void load()}
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  return (
    <div className="page">
      <IeltsTabs current="listening" />

      <div className="segmented" role="tablist" aria-label="听力模式">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'papers'}
          className={tab === 'papers' ? 'active' : ''}
          onClick={() => selectTab('papers')}
        >
          真题模考
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'mock'}
          className={tab === 'mock' ? 'active' : ''}
          onClick={() => selectTab('mock')}
        >
          自编练习
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'audio'}
          className={tab === 'audio' ? 'active' : ''}
          onClick={() => selectTab('audio')}
        >
          真题音频
        </button>
      </div>

      {tab === 'papers' && (
        <section className="section">
          <div className="section-head">
            <h2>真题（页面镜像）</h2>
            {papers && papers.length > 0 && (
              <span className="muted">
                {papers.length} 套 · {bookGroups.length} 本
              </span>
            )}
          </div>

          {papers === null ? (
            <p className="muted">正在读取题库…</p>
          ) : papers.length === 0 ? (
            <div className="glass-card audio-empty">
              <p>
                <FileText size={16} aria-hidden="true" /> 还没有导入真题。
              </p>
              <p className="muted">
                在电脑上执行
                <code>python scripts\prepare-ielts-papers.py --book 14 --test 1</code>
                ，脚本会把听力页渲染成图片并生成题库；答案放在
                <code>scripts\ielts-answers\</code> 里（人工核对，PDF 文字层的 OCR 不可靠）。
              </p>
            </div>
          ) : (
            <>
              <div className="paper-books">
                {bookGroups.map((group) => {
                  const open = openBooks.includes(group.book);
                  return (
                    <div key={group.book} className="paper-book">
                      <button
                        type="button"
                        className="paper-book-head"
                        aria-expanded={open}
                        onClick={() => toggleBook(group.book)}
                      >
                        <span className="paper-book-main">
                          <strong>剑桥雅思 {group.book}</strong>
                          <span className="paper-book-meta">
                            {group.papers.length} 套
                            <span
                              className={`paper-book-flag${
                                group.audioState === 'ready' ? '' : ' quiet'
                              }`}
                            >
                              {group.audioState === 'ready'
                                ? '音频已就绪'
                                : group.audioState === 'online'
                                  ? '音频需在线'
                                  : '音频未导入'}
                            </span>
                            {group.done > 0 ? `已做 ${group.done}/${group.papers.length}` : '还没做过'}
                          </span>
                        </span>
                        <ChevronDown
                          size={18}
                          className="paper-book-chevron"
                          aria-hidden="true"
                        />
                      </button>

                      {open && (
                        <div className="entry-group paper-book-list">
                          {group.papers.map((paper) => {
                            const best = bestByPaper.get(paper.id);
                            return (
                              <Link
                                key={paper.id}
                                to={`/english/ielts/listening/paper/${paper.id}`}
                                className="entry-row"
                              >
                                <span className="entry-icon" aria-hidden="true">
                                  <FileText size={18} />
                                </span>
                                <span className="entry-main">
                                  <strong>Test {paper.test}</strong>
                                  <span className="entry-meta">
                                    {paper.pageCount} 页 · {paper.questionCount} 题
                                    {paper.scored ? '' : ' · 只能练习'}
                                    {best
                                      ? ` · 上次 ${
                                          best.band !== null
                                            ? `Band ${best.band}`
                                            : best.totalQuestions > 0
                                              ? '练习'
                                              : `${best.scorePercent}%`
                                        }`
                                      : ''}
                                  </span>
                                </span>
                                <ChevronRight
                                  size={18}
                                  className="entry-chevron"
                                  aria-hidden="true"
                                />
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="field-hint">
                题目页是原版 PDF 排版（150 dpi），地图与表格不会失真；答案在服务端，交卷后才判分。
                音频不再随安装包发布：可下载册在「设置 → 雅思音频库」按册下载（离线可用），
                其余册用「导入 zip」。
              </p>
            </>
          )}
        </section>
      )}

      {tab === 'mock' && (
        <section className="section">
          <div className="section-head">
            <h2>模拟练习（文稿版）</h2>
          </div>
          {test ? (
            <IeltsObjectiveRunner
              storageKey="jiwei_ielts_listening"
              durationMinutes={test.durationMinutes}
              title={test.title}
              note={test.note}
              submitPath="/ielts/listening/submit"
              sections={test.sections.map((item) => ({
                id: item.id,
                title: item.title,
                transcript: item.transcript,
                questions: item.questions,
              }))}
            />
          ) : (
            <p className="muted">自编题库没能加载。</p>
          )}
        </section>
      )}

      {tab === 'audio' && (
        <section className="section">
          <div className="section-head">
            <h2>真题音频</h2>
            {choices && choices.length > 0 && <span className="muted">{choices.length} 套可用</span>}
          </div>

          {choices === null ? (
            <p className="muted">正在读取音频清单…</p>
          ) : choices.length === 0 ? (
            <div className="glass-card audio-empty">
              <p>
                <Music size={16} aria-hidden="true" /> 还没有可用的音频。
              </p>
              <p className="muted">
                安装包不再携带整册音频：可下载册在「设置 → 雅思音频库」按册下载，
                其余册用「导入 zip」把这一册导进来。
              </p>
            </div>
          ) : (
            <>
              <div className="audio-picker">
                <select
                  className="input select"
                  value={choiceKey}
                  aria-label="选择真题"
                  onChange={(event) => {
                    setChoiceKey(event.target.value);
                    setSection(1);
                  }}
                >
                  {choices.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                      {item.availability === 'cdn' ? '（在线）' : ''}
                    </option>
                  ))}
                </select>
                <div className="segmented audio-sections" role="group" aria-label="Section">
                  {activeChoice?.sections.map((item) => (
                    <button
                      key={item.section}
                      type="button"
                      className={section === item.section ? 'active' : ''}
                      aria-pressed={section === item.section}
                      onClick={() => setSection(item.section)}
                    >
                      S{item.section}
                    </button>
                  ))}
                </div>
              </div>

              {activeChoice && activeSection && audioSrc.src ? (
                <AudioPlayer
                  key={`${activeChoice.key}-${activeSection.section}-${audioNonce}`}
                  src={audioSrc.src}
                  title={`${activeChoice.label} · Section ${activeSection.section}`}
                  subtitle={
                    audioSrc.from === 'cache'
                      ? '本地缓存 · 剑桥雅思真题音频（仅本机个人练习）'
                      : audioSrc.from === 'library'
                        ? '本地导入 · 剑桥雅思真题音频（仅本机个人练习）'
                        : '在线播放 · 剑桥雅思真题音频（仅本机个人练习）'
                  }
                  from={audioSrc.from}
                  onSourceError={(origin) => {
                    /* 本地文件坏了：清掉 path 记忆并重解析，下一次会自动落到 CDN */
                    if (origin === 'cache') {
                      invalidateAudioPaths();
                      setAudioNonce((value) => value + 1);
                    }
                  }}
                  storageKey={`jiwei_ielts_audio_${activeChoice.key}_${activeSection.section}`}
                />
              ) : null}

              <p className="field-hint">
                {mediaSessionSupport() === 'none'
                  ? '当前环境不支持系统媒体控制：切到后台后播放可能被暂停，请保持页面在前台。'
                  : '退到后台或锁屏后仍可播放，通知栏与锁屏上有播放/暂停与快进 15 秒。'}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
