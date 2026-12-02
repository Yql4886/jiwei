import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Download, Mic, Square } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import ErrorState from '../components/ErrorState';
import InlineBanner from '../components/InlineBanner';
import PermissionNotice from '../components/PermissionNotice';
import { SkeletonPage } from '../components/Skeleton';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useCountdown } from '../hooks/useExamTimer';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { classifyPermission, type PermissionKind } from '../lib/permission';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import type { AttemptFull, IeltsSpeakingPublic } from '../types';
import IeltsTabs from '../components/IeltsTabs';

type PartKey = 'part1' | 'part2' | 'part3';

export default function IeltsSpeakingPage() {
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const [test, setTest] = useState<IeltsSpeakingPublic | null>(null);
  const [part, setPart] = useState<PartKey>('part1');
  const [cardIndex, setCardIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  /* 麦克风权限/能力问题：三分支文案不同（方案 §4.5） */
  const [micKind, setMicKind] = useState<PermissionKind | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  /** 录音起点（毫秒）：时长按「现在 - 起点」取整，避免累加计时多算一秒（P3-04） */
  const recordStartedAtRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const prepare = useCountdown(60);
  const talk = useCountdown((test?.part2[cardIndex]?.minutes ?? 2) * 60);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ test: IeltsSpeakingPublic }>('/ielts/speaking');
      setTest(data.test);
      setFailed(false);
    } catch {
      /* 三态拆分：原来 if (!test) 兼任 loading 与 error，失败会永久停在「加载中…」 */
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* 记录（交卷类）要硬时限：60 秒到点必须落到终态 */
  const recordSubmit = useSubmit<{ attempt: AttemptFull; checkin: { id: number } | null }>(
    (signal) => {
      if (!test) throw new Error('题库还没加载');
      return api.post<{ attempt: AttemptFull; checkin: { id: number } | null }>(
        '/ielts/speaking/attempt',
        {
          cueCardId: test.part2[cardIndex]?.id ?? '',
          durationSeconds: recordSeconds,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        },
        { timeoutMs: 60_000, signal }
      );
    },
    { deadlineMs: 60_000 }
  );
  const submitting = recordSubmit.isPending;

  useEffect(() => {
    if (!recording) return;
    /* 用「起始时间戳 + 取整」而不是每 1000ms 加一（P3-04）：
       累加法在停止时会四舍五入到下一秒，和播放器的 0:27 差一秒。
       这里统一取 floor，和 native audio 控件显示的时长一致。 */
    const id = window.setInterval(() => {
      const startedAt = recordStartedAtRef.current;
      if (startedAt === null) return;
      setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    },
    [audioUrl]
  );

  async function startRecording() {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      /* 三分支之一：设备不支持 */
      setMicKind(classifyPermission({ supported: false }));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((track) => track.stop());
      };
      /* 录音中途失败（被其他应用占用 / 设备拔出）必须离开「正在录音」假状态：
         否则会出现「时长还在走但没有音频」这种最坏的无法判断结果 */
      recorder.onerror = () => {
        setMicKind('transient');
        setMicError(
          recordSeconds > 0
            ? `录音中断：麦克风被其他应用占用（已录 ${recordSeconds} 秒，仍可回放）`
            : '录音中断：麦克风被其他应用占用'
        );
        setRecording(false);
        recorderRef.current = null;
      };
      recorder.start();
      recorderRef.current = recorder;
      setMicKind(null);
      setMicError(null);
      recordStartedAtRef.current = Date.now();
      setRecordSeconds(0);
      setRecording(true);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      const denied = name === 'NotAllowedError' || name === 'SecurityError';
      setMicKind(classifyPermission({ supported: true, denied }));
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
    recorderRef.current = null;
    /* 停止时按同一个取整规则定格，别把最后不足一秒算成一秒 */
    const startedAt = recordStartedAtRef.current;
    if (startedAt !== null) setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000));
    recordStartedAtRef.current = null;
    setRecording(false);
  }

  async function submit() {
    if (!test) return;
    const outcome = await recordSubmit.run();
    if (outcome.ok && outcome.data) {
      if (habitId) void refresh();
      showToast('口语练习已记录', { variant: 'success' });
      navigate(`/english/ielts/attempt/${outcome.data.attempt.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;
    const message =
      outcome.state === 'timeout'
        ? `记录超时：服务器没在 ${recordSubmit.deadlineSeconds} 秒内确认，请重试。`
        : outcome.state === 'offline'
          ? '记录失败：没有网络。录音只在本页内存里，重试前请不要刷新页面。'
          : '记录失败：服务器内部错误，请稍后重试。';
    showToast(message, { variant: 'danger' });
  }

  if (loading && !test) return <SkeletonPage cards={1} />;

  if (!test || failed) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <ErrorState
        kind={offline ? 'offline' : 'server'}
        title="口语题库没能加载"
        message={offline ? '当前没有网络，读不到口语题库。' : '读取口语题库时出错，可以重试。'}
        onRetry={() => void load()}
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  const card = test.part2[cardIndex];

  return (
    <div className="page page-speaking has-dock">
      <IeltsTabs current="speaking" />

      <div className="segmented">
        <button className={part === 'part1' ? 'active' : ''} onClick={() => setPart('part1')}>
          Part 1
        </button>
        <button className={part === 'part2' ? 'active' : ''} onClick={() => setPart('part2')}>
          Part 2
        </button>
        <button className={part === 'part3' ? 'active' : ''} onClick={() => setPart('part3')}>
          Part 3
        </button>
      </div>

      {part === 'part1' && (
        <section className="section">
          <div className="section-head">
            <h2>日常问答（每题 20-30 秒）</h2>
          </div>
          {test.part1.map((topic) => (
            <div className="glass-card speaking-card" key={topic.id}>
              <strong>{topic.topic}</strong>
              <ul className="question-list">
                {topic.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ))}
          <p className="muted">建议直接对着下面的录音按钮说，说完回放听自己的流利度。</p>
        </section>
      )}

      {part === 'part2' && card && (
        <section className="section">
          <div className="section-head">
            <h2>个人陈述</h2>
            <span className="muted">
              {cardIndex + 1}/{test.part2.length}
            </span>
          </div>
          <div className="glass-card speaking-card">
            <p className="essay-label">Cue card</p>
            <p className="essay-prompt">{card.cueCard}</p>
            <ul className="question-list">
              {card.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <div className="speaking-timers">
              <button
                type="button"
                className={`speak-timer${prepare.running ? ' active' : ''}`}
                onClick={prepare.start}
              >
                <span>准备 · 1 分钟</span>
                <strong className="num">{formatClock(prepare.remaining)}</strong>
              </button>
              <button
                type="button"
                className={`speak-timer${talk.running ? ' active' : ''}`}
                onClick={talk.start}
              >
                <span>陈述 · {card.minutes} 分钟</span>
                <strong className="num">{formatClock(talk.remaining)}</strong>
              </button>
            </div>
            <p className="field-hint">两个计时器互相独立；到 0 不会自动停止录音。</p>
            <div className="segmented">
              {test.part2.map((item, index) => (
                <button
                  key={item.id}
                  className={index === cardIndex ? 'active' : ''}
                  onClick={() => {
                    setCardIndex(index);
                    prepare.reset();
                    talk.reset();
                  }}
                >
                  第 {index + 1} 张
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {part === 'part3' && (
        <section className="section">
          <div className="section-head">
            <h2>深入讨论</h2>
          </div>
          {test.part3.map((topic) => (
            <div className="glass-card speaking-card" key={topic.id}>
              <strong>{topic.topic}</strong>
              <ul className="question-list">
                {topic.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>录音回放</h2>
          {audioUrl && <span className="muted">已录制 <span className="num">{formatClock(recordSeconds)}</span></span>}
        </div>
        <div className="glass-card speaking-recorder">
          {recording ? (
            <button className="btn btn-danger btn-block btn-large" onClick={stopRecording}>
              <Square size={18} fill="currentColor" aria-hidden="true" />
              停止录音
            </button>
          ) : (
            <button className="btn btn-primary btn-block btn-large" onClick={() => void startRecording()}>
              <Mic size={18} aria-hidden="true" />
              开始录音
            </button>
          )}
          {/* 录音状态必须显式：红点 + 时长（不是只让按钮变个色） */}
          {recording && (
            <p className="recording-status" role="status" aria-live="polite">
              <span className="rec-dot" aria-hidden="true" />
              正在录音 <span className="num">{formatClock(recordSeconds)}</span>
            </p>
          )}
          {/* 录音只在本页内存：必须明说，否则用户会以为被保存了 */}
          <p className="field-hint">
            录音只存在当前页面，刷新或离开就没了——想留下请用下面的「下载」按钮，或自行录屏。
          </p>
          {micError && (
            <InlineBanner variant="warn" title="录音中断">
              {micError}
            </InlineBanner>
          )}
          {micKind && !recording && (
            <PermissionNotice
              kind={micKind}
              subject="microphone"
              onRetry={() => void startRecording()}
              onFallback={() => {
                setMicKind(null);
                setMicError(null);
              }}
            />
          )}
          {audioUrl && (
            <div className="speaking-playback">
              <audio controls src={audioUrl} />
              <a className="btn btn-ghost btn-small" href={audioUrl} download="ielts-speaking.webm">
                <Download size={15} aria-hidden="true" />
                下载
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>自评清单</h2>
          <span className="muted">
            {Object.values(checks).filter(Boolean).length}/{test.checklist.length}
          </span>
        </div>
        <div className="glass-card checklist">
          {test.checklist.map((item) => (
            <label className="checklist-row" key={item}>
              <input
                type="checkbox"
                checked={Boolean(checks[item])}
                onChange={(event) => setChecks((prev) => ({ ...prev, [item]: event.target.checked }))}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </section>

      <div className="exam-actions">
        <button className="btn btn-primary btn-block btn-large" onClick={() => setSheetOpen(true)}>
          <ClipboardCheck size={18} />
          记录本次练习
        </button>
      </div>

      <BottomSheet open={sheetOpen} title="记录口语练习" onClose={() => setSheetOpen(false)} dismissOnOverlay={!submitting}>
        <div className="exam-summary">
          <div>
            <span>录音时长</span>
            <strong>{formatClock(recordSeconds)}</strong>
          </div>
          <div>
            <span>自评</span>
            <strong>
              {Object.values(checks).filter(Boolean).length}/{test.checklist.length}
            </strong>
          </div>
          <div>
            <span>题卡</span>
            <strong>{cardIndex + 1}</strong>
          </div>
        </div>
        <label className="field">
          <span>关联习惯（记录后自动打卡，可不选）</span>
          <select
            className="input select"
            value={habitId ?? ''}
            onChange={(event) => setHabitId(event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">不关联</option>
            {habits.map((habit) => (
              <option key={habit.id} value={habit.id}>
                {habit.name}
              </option>
            ))}
          </select>
        </label>
        {recordSubmit.error && !submitting && (
          <InlineBanner variant="warn" title="这次没有记录成功">
            {recordSubmit.error} 录音只在本页内存里，重试前请不要刷新页面。
          </InlineBanner>
        )}
        <div className="sheet-actions">
          <button
            className="btn btn-ghost btn-block"
            onClick={() => setSheetOpen(false)}
            disabled={submitting}
          >
            继续练习
          </button>
          <button
            className="btn btn-primary btn-block"
            onClick={() => void submit()}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? '记录中…' : recordSubmit.error ? '重试记录' : '确认记录'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
