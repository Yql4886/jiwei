import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ClipboardList, Headphones, Image as ImageIcon, ListMusic, Timer } from 'lucide-react';
import AudioPlayer from '../components/AudioPlayer';
import BottomSheet from '../components/BottomSheet';
import ErrorState from '../components/ErrorState';
import ImageViewer from '../components/ImageViewer';
import { SkeletonPage } from '../components/Skeleton';
import { PaperReviewList, PaperScoreGrid, sectionOfQuestion } from '../components/IeltsPaperResult';
import { useToast } from '../hooks/useToast';
import { api } from '../api';
import type { IeltsPaperDetail, IeltsPaperSubmitResult } from '../types';
import { localDateString } from '../lib/date';
import { formatClock } from '../lib/geo';
import { loadAudioLibrary, type AudioChoice } from '../lib/ieltsAudio';
import { invalidateAudioPaths } from '../lib/audioCache';
import { useAudioSource } from '../hooks/useAudioSource';

const ANSWERS_KEY = (id: string) => `jiwei_ielts_paper_${id}`;

function loadDraft(id: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(ANSWERS_KEY(id));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * 真题模考（方案 B · 页面镜像）。
 *
 * 三块拼在一起：
 * 1. 题目页图片（原版排版，地图/表格不会失真）+ 分节跳页；
 * 2. 40 格答题卡（文本输入，支持 1-40 缺答）；
 * 3. 音频播放器（复用 AudioPlayer：后台播放、变速、MediaSession）。
 *
 * 提交后才由服务端判分 —— 答案不下发到页面，页面也不可能"作弊"。
 */
export default function IeltsPaperPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [paper, setPaper] = useState<IeltsPaperDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>(() => loadDraft(id));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<IeltsPaperSubmitResult | null>(null);
  const [section, setSection] = useState(1);
  const [showPages, setShowPages] = useState(false);
  const [pendingJump, setPendingJump] = useState<number | null>(null);
  /* 全屏查看器：点任意一页放大读（P1-02） */
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  /* 整套连播 + 考场计时（P2-07） */
  const [playAll, setPlayAll] = useState(false);
  const [examStartedAt, setExamStartedAt] = useState<number | null>(null);
  const [, setExamTick] = useState(0);
  const [audioChoicesList, setAudioChoices] = useState<AudioChoice[]>([]);
  /* 本地缓存文件损坏时 +1：让 useAudioSource 重新解析（cache → library → cdn） */
  const [audioNonce, setAudioNonce] = useState(0);
  const startedAtRef = useRef<number>(Date.now());
  const pageRefs = useRef<Map<number, HTMLButtonElement | null>>(new Map());
  const reviewRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ paper: IeltsPaperDetail }>(`/ielts/listening/paper/${id}`);
      setPaper(data.paper);
      setFailed(false);
      startedAtRef.current = Date.now();
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  /* 音频清单：按「书 + 套」找对应的一套，找不到就只显示题面 */
  useEffect(() => {
    void loadAudioLibrary().then(setAudioChoices).catch(() => setAudioChoices([]));
  }, []);

  /* 答题进度落 localStorage：强制关掉 App 再进来不丢（§5.5 验收项） */
  useEffect(() => {
    if (!id) return;
    try {
      localStorage.setItem(ANSWERS_KEY(id), JSON.stringify(answers));
    } catch {
      /* 隐私模式忽略 */
    }
  }, [answers, id]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((value) => value.trim().length > 0).length,
    [answers]
  );

  const audioChoice = useMemo(() => {
    if (!paper) return null;
    return (
      audioChoicesList.find(
        (item) => item.key === `book-${paper.book}-test-${paper.test}`
      ) ?? null
    );
  }, [audioChoicesList, paper]);

  const audioSection = audioChoice?.sections.find((item) => item.section === section) ?? null;
  /* 本地导入的音轨要先从 IndexedDB 读出来、缓存要跨桥 stat，所以地址是异步解析的 */
  const audioSrc = useAudioSource(audioSection?.file ?? null, audioNonce);

  const jumpToSection = useCallback(
    (next: number) => {
      setSection(next);
      const pages = paper?.sections[String(next)] ?? [];
      const first = pages[0];
      if (first) {
        pageRefs.current.get(first)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [paper]
  );

  /** 交卷后点某道题：展开题目页并滚到它所在的那一节（答案定位） */
  const jumpToQuestion = useCallback((questionNo: number) => {
    setShowPages(true);
    setSection(sectionOfQuestion(questionNo));
    setPendingJump(questionNo);
  }, []);

  /* 题目页是异步渲染出来的，等这一帧挂上 ref 再滚，否则 scrollIntoView 找不到节点 */
  useEffect(() => {
    if (!showPages || pendingJump === null) return;
    const first = paper?.sections[String(sectionOfQuestion(pendingJump))]?.[0];
    if (first) pageRefs.current.get(first)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setPendingJump(null);
  }, [showPages, pendingJump, paper]);

  /* 考场节奏：听力 30 分钟 + 抄写答案 10 分钟（真实纸笔考试流程） */
  const EXAM_SECONDS = 30 * 60;
  const TRANSFER_SECONDS = 10 * 60;
  const examElapsed = examStartedAt === null ? 0 : Math.floor((Date.now() - examStartedAt) / 1000);
  const inTransfer = examElapsed >= EXAM_SECONDS;
  const examRemaining = inTransfer
    ? Math.max(0, EXAM_SECONDS + TRANSFER_SECONDS - examElapsed)
    : Math.max(0, EXAM_SECONDS - examElapsed);

  useEffect(() => {
    if (examStartedAt === null) return;
    const id = window.setInterval(() => setExamTick((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [examStartedAt]);

  useEffect(() => {
    if (examStartedAt === null) return;
    if (examElapsed >= EXAM_SECONDS + TRANSFER_SECONDS) {
      setExamStartedAt(null);
      showToast('考试计时结束（30 分钟听力 + 10 分钟抄写）', { variant: 'info' });
    }
  }, [examElapsed, examStartedAt, showToast]);

  const audioSections = useMemo(() => audioChoice?.sections ?? [], [audioChoice]);

  /** 连播：本节播完切到下一节；返回 false 表示已经是最后一节 */
  const handleAudioEnded = useCallback(() => {
    if (!playAll) return;
    const next = audioSections.find((item) => item.section > section);
    if (!next) {
      setPlayAll(false);
      showToast('四节都放完了，可以开始检查答案', { variant: 'success' });
      return;
    }
    jumpToSection(next.section);
  }, [audioSections, jumpToSection, playAll, section, showToast]);

  function togglePlayAll() {
    const next = !playAll;
    setPlayAll(next);
    /* 当前节没有音频时，从第一节开始，否则「连播」按钮看起来没反应 */
    if (next && !audioSection) {
      const first = audioSections[0];
      if (first) jumpToSection(first.section);
    }
  }

  /** 题目页列表（主流程与结果页共用）：点任意一页进全屏查看器 */  function renderPages(pages: IeltsPaperDetail['pages']) {
    return (
      <div className="paper-pages">
        {pages.map((page, index) => (
          <button
            type="button"
            key={page.page}
            className="paper-page-card"
            ref={(node) => pageRefs.current.set(page.page, node)}
            onClick={() => setViewerIndex(index)}
            aria-label={`放大第 ${page.page} 页`}
          >
            <img src={page.url} alt={`${paper?.title ?? '真题'} 第 ${page.page} 页`} loading="lazy" />
          </button>
        ))}
      </div>
    );
  }

  async function submit() {
    if (!paper || submitting) return;
    if (answeredCount === 0) {
      showToast('先答一题再交卷', { variant: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      const data = await api.post<IeltsPaperSubmitResult>(
        `/ielts/listening/paper/${paper.id}/submit`,
        {
          answers,
          durationSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
          checkinDate: localDateString(),
        }
      );
      setResult(data);
      setSheetOpen(false);
      try {
        localStorage.removeItem(ANSWERS_KEY(paper.id));
      } catch {
        /* 忽略 */
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '提交失败';
      showToast(message, { variant: 'danger' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <SkeletonPage cards={2} />;
  if (!paper || failed) {
    return (
      <ErrorState
        kind="server"
        title="这套真题没能加载"
        message="可能是这套题还没导入，或者题库数据损坏。"
        hint="用 scripts/prepare-ielts-papers.py 重新生成这套题即可。"
        onRetry={() => void load()}
        secondary={{ label: '返回听力', onClick: () => navigate('/english/ielts/listening') }}
      />
    );
  }

  if (result) {
    return (
      <div className="page paper-page has-dock">
        <section className="glass-card paper-result">
          <p className="eyebrow">{paper.title} · 已交卷</p>
          {result.practice || !result.score ? (
            <>
              <h1>练习模式</h1>
              <p className="muted">
                这套真题还没有可靠的答案，所以不判分。你答了{' '}
                <strong className="num">{result.result.length}</strong> 题，答案已记录在练习历史里。
              </p>
            </>
          ) : (
            <>
              <h1>
                {result.band === null ? `${result.score.scorePercent}%` : `Band ${result.band}`}
              </h1>
              <p className="muted">
                答对 {result.score.correct} / {result.score.total} 题
                {result.result.some((item) => item.nearMiss) ? ' · 有题只差一个字母' : ''}
              </p>
            </>
          )}
          <PaperScoreGrid items={result.result} practice={result.practice} />
          <div className="paper-result-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/english/ielts/listening')}>
              返回听力
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowPages((prev) => !prev)}
              aria-expanded={showPages}
            >
              <ImageIcon size={16} aria-hidden="true" />
              {showPages ? '收起题目页' : '回看题目页'}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {result.practice ? '看我提交的答案' : '看错题明细'}
            </button>
          </div>
        </section>

        <section className="section" ref={reviewRef}>
          <div className="section-head">
            <h2>{result.practice ? '我提交的答案' : '逐题明细'}</h2>
            <span className="muted">
              {result.practice ? `已填 ${result.result.length} 题` : `${result.score?.total ?? paper.questionCount} 题`}
            </span>
          </div>
          <p className="field-hint">
            点任意一题，跳到它在原卷里所在的那一节；对错与正确答案都在这张表里。
          </p>
          <PaperReviewList
            items={result.result}
            practice={result.practice}
            onJump={jumpToQuestion}
          />
        </section>

        {showPages && (
          <section className="section">
            <div className="section-head">
              <h2>原卷题目页</h2>
              <span className="muted">
                {paper.sections[String(section)]?.length
                  ? `第 ${section} 节 · 第 ${paper.sections[String(section)][0]} 页起`
                  : ''}
              </span>
            </div>
            <div className="segmented paper-sections" role="group" aria-label="分节">
              {[1, 2, 3, 4].map((item) => (
                <button
                  key={item}
                  type="button"
                  className={section === item ? 'active' : ''}
                  aria-pressed={section === item}
                  onClick={() => jumpToSection(item)}
                >
                  S{item}
                </button>
              ))}
            </div>
            {renderPages(paper.pages)}
          </section>
        )}

        {viewerIndex !== null && (
          <ImageViewer
            pages={paper.pages}
            startIndex={viewerIndex}
            title={paper.title}
            onClose={() => setViewerIndex(null)}
          />
        )}
      </div>
    );
  }
  return (
    <div className="page paper-page has-dock">
      <div className="paper-toolbar">
        <div className="paper-toolbar-title">
          <strong>{paper.title}</strong>
          <span className="muted">
            {paper.pages.length} 页 · {paper.questionCount} 题
            {paper.scored ? '' : ' · 暂无答案，只能练习'}
          </span>
        </div>
      </div>

      <div className="segmented paper-sections" role="group" aria-label="分节">
        {[1, 2, 3, 4].map((item) => (
          <button
            key={item}
            type="button"
            className={section === item ? 'active' : ''}
            aria-pressed={section === item}
            onClick={() => jumpToSection(item)}
          >
            S{item}
          </button>
        ))}
      </div>

      <div className="paper-modes">
        <button
          type="button"
          className={`chip${playAll ? ' active' : ''}`}
          aria-pressed={playAll}
          onClick={togglePlayAll}
        >
          <ListMusic size={14} aria-hidden="true" />
          连播 S1→S4
        </button>
        <button
          type="button"
          className={`chip${examStartedAt !== null ? ' active' : ''}`}
          aria-pressed={examStartedAt !== null}
          onClick={() => setExamStartedAt((prev) => (prev === null ? Date.now() : null))}
        >
          <Timer size={14} aria-hidden="true" />
          考场计时
        </button>
        {examStartedAt !== null && (
          <span className={`paper-clock num${examRemaining === 0 ? ' error-text' : ''}`}>
            {inTransfer ? '抄写答案' : '听力'} {formatClock(examRemaining)}
          </span>
        )}
      </div>

      {audioChoice && audioSection && audioSrc.src ? (
        <AudioPlayer
          key={`${audioChoice.key}-${audioSection.section}-${audioNonce}`}
          src={audioSrc.src}
          title={`${paper.title} · Section ${audioSection.section}`}
          subtitle={
            audioSrc.from === 'cache'
              ? '本地缓存 · 剑桥雅思真题音频（仅本机个人练习）'
              : audioSrc.from === 'library'
                ? '本地导入 · 剑桥雅思真题音频（仅本机个人练习）'
                : '在线播放 · 剑桥雅思真题音频（仅本机个人练习）'
          }
          from={audioSrc.from}
          onSourceError={(origin) => {
            if (origin === 'cache') {
              invalidateAudioPaths();
              setAudioNonce((value) => value + 1);
            }
          }}
          storageKey={`jiwei_ielts_audio_${audioChoice.key}_${audioSection.section}`}
          autoPlay={playAll}
          onEnded={handleAudioEnded}
        />
      ) : (
        <div className="inline-notice" role="status">
          <Headphones size={16} aria-hidden="true" />
          <span>
            第 {paper.book} 册的音频还不在本地。可以在「雅思音频库」按册下载（离线可听），
            或导入这一册的 zip；都没准备时会走在线播放。
          </span>
          <button className="btn btn-ghost btn-small" onClick={() => navigate('/settings')}>
            去音频库
          </button>
        </div>
      )}

      {renderPages(paper.pages)}

      {viewerIndex !== null && (
        <ImageViewer
          pages={paper.pages}
          startIndex={viewerIndex}
          title={paper.title}
          onClose={() => setViewerIndex(null)}
        />
      )}

      <div className="paper-bottom">
        <span className="paper-bottom-count">
          已答 <strong className="num">{answeredCount}</strong>/{paper.questionCount}
        </span>
        <button className="btn btn-secondary" onClick={() => setSheetOpen(true)}>
          <ClipboardList size={16} />
          答题卡
        </button>
        <button
          className="btn btn-primary"
          onClick={() => void submit()}
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting ? '提交中…' : paper.scored ? '交卷出分' : '交卷（练习）'}
        </button>
      </div>

      <BottomSheet
        open={sheetOpen}
        title={`答题卡 · ${paper.title}`}
        onClose={() => setSheetOpen(false)}
      >
        <p className="muted paper-sheet-hint">
          按题号填答案；选择/匹配题直接填字母（如 B），填空照抄听到的词。
          <Headphones size={14} aria-hidden="true" /> 音频可以在上面按节切换。
        </p>
        <div className="paper-sheet">
          {Array.from({ length: paper.questionCount }).map((_, index) => {
            const no = index + 1;
            return (
              <label key={no} className="paper-sheet-cell">
                <span className="paper-sheet-no">{no}</span>
                <input
                  className="input paper-sheet-input"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="答案"
                  value={answers[String(no)] ?? ''}
                  onChange={(event) =>
                    setAnswers((prev) => ({ ...prev, [String(no)]: event.target.value }))
                  }
                  aria-label={`第 ${no} 题答案`}
                />
              </label>
            );
          })}
        </div>
        <div className="paper-sheet-actions">
          <button
            className="btn btn-ghost"
            onClick={() => {
              setAnswers({});
              showToast('已清空本卷答案', { variant: 'info' });
            }}
          >
            清空
          </button>
          <button className="btn btn-primary" onClick={() => void submit()} disabled={submitting}>
            {submitting ? '判分中…' : paper.scored ? '交卷出分' : '交卷（练习）'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
