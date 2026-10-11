import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import QuizQuestions from '../components/QuizQuestions';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useExamTimer, useStoredState } from '../hooks/useExamTimer';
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
  backTo: string;
  submitPath: string;
  sections: RunnerSection[];
}

/** 雅思阅读 / 听力共用的答题器：分节答题、计时、交卷并换算 band */
export default function IeltsObjectiveRunner({
  storageKey,
  durationMinutes,
  title,
  note,
  backTo,
  submitPath,
  sections,
}: IeltsObjectiveRunnerProps) {
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const [answers, setAnswers] = useStoredState<Record<string, number>>(storageKey, {});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  async function submit() {
    setSubmitting(true);
    try {
      const data = await api.post<{ attempt: AttemptFull; checkin: { id: number } | null; band: number | null }>(
        submitPath,
        {
          answers,
          durationSeconds: timer.elapsed,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        }
      );
      if (habitId) void refresh();
      setAnswers({});
      showToast(
        data.band === null
          ? `已交卷：${data.attempt.correctCount}/${data.attempt.totalQuestions}`
          : `已交卷：${data.attempt.correctCount}/${data.attempt.totalQuestions} · Band ${data.band}`
      );
      navigate(`/english/ielts/attempt/${data.attempt.id}`, { replace: true });
    } catch {
      showToast('交卷失败，请稍后再试');
      setSubmitting(false);
    }
  }

  let numbering = 1;

  return (
    <div className="page exam-page">
      <section className="exam-bar glass-card">
        <Link to={backTo} className="run-back">
          <ArrowLeft size={16} />
          雅思
        </Link>
        <div className="exam-bar-info">
          <strong>{title}</strong>
          <span className={timer.remaining === 0 ? 'error-text' : 'muted'}>
            剩余 {formatClock(timer.remaining)} · 已答 {answered}/{allIds.length}
          </span>
        </div>
      </section>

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
                <summary>听力文稿（音频待接入）</summary>
                <p>{section.transcript}</p>
              </details>
            )}
            <QuizQuestions
              items={section.questions}
              answers={answers}
              onSelect={select}
              startNumber={start}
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

      <BottomSheet open={sheetOpen} title="确认交卷" onClose={() => setSheetOpen(false)}>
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
                {habit.icon} {habit.name}
              </option>
            ))}
          </select>
        </label>
        <div className="sheet-actions">
          <button className="btn btn-ghost btn-block" onClick={() => setSheetOpen(false)}>
            继续答题
          </button>
          <button className="btn btn-primary btn-block" onClick={() => void submit()} disabled={submitting}>
            {submitting ? '交卷中…' : '确认交卷'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
