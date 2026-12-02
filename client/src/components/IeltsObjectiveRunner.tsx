import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import InlineBanner from '../components/InlineBanner';
import QuestionNav, { useCurrentQuestion } from '../components/QuestionNav';
import QuizQuestions from '../components/QuizQuestions';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useExamTimer, useStoredState } from '../hooks/useExamTimer';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import type { AttemptFull, QuizQuestion } from '../types';

export interface RunnerSection {
  id: string;
  title: string;
  /** 阅读原文 */
  text?: string;
  /** 听力文稿 */
  transcript?: string;
  questions: QuizQuestion[];
}

interface IeltsObjectiveRunnerProps {
  storageKey: string;
  durationMinutes: number;
  title: string;
  note?: string;
  submitPath: string;
  sections: RunnerSection[];
}

/** 雅思阅读 / 听力共用的答题器：分节答题、计时、交卷并换算 band */
export default function IeltsObjectiveRunner({
  storageKey,
  durationMinutes,
  title,
  note,
  submitPath,
  sections,
}: IeltsObjectiveRunnerProps) {
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const [answers, setAnswers] = useStoredState<Record<string, number>>(storageKey, {});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const timer = useExamTimer(durationMinutes);

  const select = useCallback(
    (id: string, index: number) => setAnswers((prev) => ({ ...prev, [id]: index })),
    [setAnswers]
  );

  const allIds = useMemo(
    () => sections.flatMap((section) => section.questions.map((question) => question.id)),
    [sections]
  );
  const answered = allIds.filter((id) => typeof answers[id] === 'number').length;

  /* 交卷硬时限 60 秒；答案由 useStoredState 存在本机，任何终态都不会丢 */
  const submitAttempt = useSubmit<{
    attempt: AttemptFull;
    checkin: { id: number } | null;
    band: number | null;
  }>(
    (signal) =>
      api.post<{ attempt: AttemptFull; checkin: { id: number } | null; band: number | null }>(
        submitPath,
        {
          answers,
          durationSeconds: timer.elapsed,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        },
        { timeoutMs: 60_000, signal }
      ),
    { deadlineMs: 60_000 }
  );
  const submitting = submitAttempt.isPending;

  async function submit() {
    const outcome = await submitAttempt.run();
    if (outcome.ok && outcome.data) {
      const data = outcome.data;
      if (habitId) void refresh();
      setAnswers({});
      showToast(
        data.band === null
          ? `已交卷：${data.attempt.correctCount}/${data.attempt.totalQuestions}`
          : `已交卷：${data.attempt.correctCount}/${data.attempt.totalQuestions} · Band ${data.band}`,
        { variant: 'success' }
      );
      navigate(`/english/ielts/attempt/${data.attempt.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;
    const message =
      outcome.state === 'timeout'
        ? `交卷超时：服务器没在 ${submitAttempt.deadlineSeconds} 秒内确认。你的答案还在本机，可以直接重试。`
        : outcome.state === 'offline'
          ? '交卷失败：没有网络。你的答案还在本机，联网后重试即可。'
          : '交卷失败：服务器内部错误，请稍后重试。你的答案还在本机。';
    showToast(message, { variant: 'danger' });
  }

  let numbering = 1;

  const currentQuestionId = useCurrentQuestion(allIds);
  const jumpToQuestion = useCallback((id: string) => {
    document.getElementById(`q-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);

  return (
    <div className="page exam-page has-dock">
      <section className="exam-bar glass-card">
        <div className="exam-bar-info">
          <strong>{title}</strong>
          {/* 倒计时每秒变一次，必须等宽数字 */}
          <span className={`num${timer.remaining === 0 ? ' error-text' : ' muted'}`}>
            剩余 {formatClock(timer.remaining)} · 已答 {answered}/{allIds.length}
          </span>
        </div>
      </section>

      {/* 三态九宫格题号导航 + 跳到第一道未答 */}
      <QuestionNav
        ids={allIds}
        answers={answers}
        currentId={currentQuestionId}
        onJump={jumpToQuestion}
      />

      {note && <p className="muted">{note}</p>}

      {sections.map((section) => {
        const start = numbering;
        numbering += section.questions.length;
        return (
          <section className="section" key={section.id}>
            <div className="section-head">
              <h2>{section.title}</h2>
              <span className="muted">{section.questions.length} 题</span>
            </div>
            {section.text && (
              <details className="glass-card reading-passage" open>
                <summary>阅读原文</summary>
                <p>{section.text}</p>
              </details>
            )}
            {section.transcript && (
              <details className="glass-card reading-passage" open>
                <summary>听力文稿（自编模拟题，与「真题音频」不是同一套）</summary>
                <p>{section.transcript}</p>
              </details>
            )}
            <QuizQuestions
              items={section.questions}
              answers={answers}
              onSelect={select}
              startNumber={start}
              idPrefix="q-"
            />
          </section>
        );
      })}

      <div className="exam-actions">
        <button className="btn btn-primary btn-block btn-large" onClick={() => setSheetOpen(true)}>
          <ClipboardCheck size={18} />
          交卷
        </button>
      </div>

      <BottomSheet open={sheetOpen} title="确认交卷" onClose={() => setSheetOpen(false)} dismissOnOverlay={!submitting}>
        <div className="exam-summary">
          <div>
            <span>已答</span>
            <strong>
              {answered}/{allIds.length}
            </strong>
          </div>
          <div>
            <span>未答</span>
            <strong>{allIds.length - answered}</strong>
          </div>
          <div>
            <span>用时</span>
            <strong>{formatClock(timer.elapsed)}</strong>
          </div>
        </div>
        <label className="field">
          <span>关联习惯（交卷后自动打卡，可不选）</span>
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
        {submitAttempt.error && !submitting && (
          <InlineBanner variant="warn" title="这次没有交卷成功">
            {submitAttempt.error} 你的答案还在本机，可以直接重试。
          </InlineBanner>
        )}
        <div className="sheet-actions">
          <button
            className="btn btn-ghost btn-block"
            onClick={() => setSheetOpen(false)}
            disabled={submitting}
          >
            继续答题
          </button>
          <button
            className="btn btn-primary btn-block"
            onClick={() => void submit()}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? '交卷中…' : submitAttempt.error ? '重试交卷' : '确认交卷'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
