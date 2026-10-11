import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import QuizQuestions from '../components/QuizQuestions';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useExamTimer, useStoredState } from '../hooks/useExamTimer';
import { useToast } from '../hooks/useToast';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import { wordCount } from '../lib/text';
import type { ExamPaperPublic, ExamSubmitResult, QuizQuestion } from '../types';
import { SkeletonPage } from '../components/Skeleton';

function ClozePassage({ passage }: { passage: string }) {
  const parts = passage.split(/(\{\{\d+\}\})/g);
  return (
    <p className="cloze-passage">
      {parts.map((part, index) => {
        const match = part.match(/^\{\{(\d+)\}\}$/);
        if (match) {
          return (
            <span className="cloze-blank" key={`blank-${index}`}>
              {match[1]}
            </span>
          );
        }
        return <span key={`text-${index}`}>{part}</span>;
      })}
    </p>
  );
}

export default function ExamTakePage() {
  const { paperId = '' } = useParams();
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();

  const [paper, setPaper] = useState<ExamPaperPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const [translationText, setTranslationText] = useState('');
  const [writingText, setWritingText] = useState('');

  const [answers, setAnswers, resetAnswers] = useStoredState<Record<string, number>>(
    `jiwei_exam_${paperId}`,
    {}
  );
  const [drafts, setDrafts, resetDrafts] = useStoredState<{ translation: string; writing: string }>(
    `jiwei_exam_${paperId}_draft`,
    { translation: '', writing: '' }
  );

  const timer = useExamTimer(paper?.durationMinutes ?? 130);

  useEffect(() => {
    setTranslationText(drafts.translation);
    setWritingText(drafts.writing);
    // 只在首次挂载时恢复草稿，避免每次输入都回写
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ paper: ExamPaperPublic }>(`/exams/${paperId}`)
      .then((data) => {
        if (alive) setPaper(data.paper);
      })
      .catch(() => {
        if (alive) showToast('试卷不存在');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [paperId, showToast]);

  const select = useCallback(
    (id: string, index: number) => {
      setAnswers((prev) => ({ ...prev, [id]: index }));
    },
    [setAnswers]
  );

  const objectiveIds = useMemo(() => {
    if (!paper) return [] as string[];
    const ids: string[] = [];
    for (const section of paper.sections) {
      if (section.kind === 'vocab') section.questions?.forEach((item) => ids.push(item.id));
      if (section.kind === 'cloze') section.blanks?.forEach((item) => ids.push(item.id));
      if (section.kind === 'reading') {
        section.passages?.forEach((passage) => passage.questions.forEach((item) => ids.push(item.id)));
      }
    }
    return ids;
  }, [paper]);

  const answered = objectiveIds.filter((id) => typeof answers[id] === 'number').length;
  const unanswered = objectiveIds.length - answered;

  async function submit() {
    if (!paper) return;
    setSubmitting(true);
    try {
      const writing = [
        translationText.trim() ? `【翻译】\n${translationText.trim()}` : '',
        writingText.trim() ? `【写作】\n${writingText.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const data = await api.post<ExamSubmitResult>(`/exams/${paper.id}/submit`, {
        answers,
        writing,
        durationSeconds: timer.elapsed,
        habitId,
        checkinDate: habitId ? localDateString() : undefined,
      });
      if (habitId) void refresh();
      resetAnswers();
      resetDrafts();
      showToast(`已交卷：${data.attempt.correctCount}/${data.attempt.totalQuestions} 正确`);
      navigate(`/english/attempt/${data.attempt.id}`, { replace: true });
    } catch {
      showToast('交卷失败，请稍后再试');
      setSubmitting(false);
    }
  }

  if (loading) return <SkeletonPage cards={1} />;
  if (!paper) {
    return (
      <div className="page">
        <div className="empty-state glass-card">
          <p>找不到这套试卷</p>
          <Link to="/english/exam" className="btn btn-primary">
            回到模考列表
          </Link>
        </div>
      </div>
    );
  }

  let numbering = 1;

  return (
    <div className="page exam-page">
      <section className="exam-bar glass-card">
        <Link to="/english/exam" className="run-back">
          <ArrowLeft size={16} />
          模考
        </Link>
        <div className="exam-bar-info">
          <strong>{paper.title}</strong>
          <span className={timer.remaining === 0 ? 'error-text' : 'muted'}>
            剩余 {formatClock(timer.remaining)} · 已答 {answered}/{objectiveIds.length}
          </span>
        </div>
      </section>

      {timer.remaining === 0 && (
        <p className="error-text">已到建议用时，可以继续作答，也可以直接交卷。</p>
      )}

      {paper.sections.map((section) => {
        if (section.kind === 'vocab') {
          const items = section.questions ?? [];
          const start = numbering;
          numbering += items.length;
          return (
            <section className="section" key={section.title}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <span className="muted">{items.length} 题</span>
              </div>
              <QuizQuestions items={items} answers={answers} onSelect={select} startNumber={start} />
            </section>
          );
        }

        if (section.kind === 'cloze') {
          const blanks = section.blanks ?? [];
          const items: QuizQuestion[] = blanks.map((blank, index) => ({
            id: blank.id,
            stem: `第 ${index + 1} 空`,
            options: blank.options,
          }));
          const start = numbering;
          numbering += items.length;
          return (
            <section className="section" key={section.title}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <span className="muted">{items.length} 空</span>
              </div>
              <div className="glass-card">
                <ClozePassage passage={section.passage ?? ''} />
              </div>
              <QuizQuestions items={items} answers={answers} onSelect={select} startNumber={start} />
            </section>
          );
        }

        if (section.kind === 'reading') {
          return (
            <section className="section" key={section.title}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <span className="muted">
                  {(section.passages ?? []).reduce((sum, item) => sum + item.questions.length, 0)} 题
                </span>
              </div>
              {(section.passages ?? []).map((passage) => {
                const start = numbering;
                numbering += passage.questions.length;
                return (
                  <div className="reading-block" key={passage.id}>
                    <details className="glass-card reading-passage" open>
                      <summary>{passage.title}</summary>
                      <p>{passage.text}</p>
                    </details>
                    <QuizQuestions
                      items={passage.questions}
                      answers={answers}
                      onSelect={select}
                      startNumber={start}
                    />
                  </div>
                );
              })}
            </section>
          );
        }

        if (section.kind === 'translation') {
          return (
            <section className="section" key={section.title}>
              <div className="section-head">
                <h2>{section.title}</h2>
                <span className="muted">{wordCount(translationText)} 词</span>
              </div>
              <div className="glass-card essay-card">
                <p className="essay-prompt">{section.prompt}</p>
                <textarea
                  className="input essay-input"
                  placeholder="在这里写译文…"
                  value={translationText}
                  onChange={(event) => {
                    setTranslationText(event.target.value);
                    setDrafts((prev) => ({ ...prev, translation: event.target.value }));
                  }}
                />
              </div>
            </section>
          );
        }

        return (
          <section className="section" key={section.title}>
            <div className="section-head">
              <h2>{section.title}</h2>
              <span className="muted">
                {wordCount(writingText)} 词（要求 {section.minWords ?? 120}+）
              </span>
            </div>
            <div className="glass-card essay-card">
              <p className="essay-prompt">{section.prompt}</p>
              <textarea
                className="input essay-input"
                placeholder="在这里写作文…"
                value={writingText}
                onChange={(event) => {
                  setWritingText(event.target.value);
                  setDrafts((prev) => ({ ...prev, writing: event.target.value }));
                }}
              />
            </div>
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
              {answered}/{objectiveIds.length}
            </strong>
          </div>
          <div>
            <span>未答</span>
            <strong>{unanswered}</strong>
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
          <button
            className="btn btn-primary btn-block"
            onClick={() => void submit()}
            disabled={submitting}
          >
            {submitting ? '交卷中…' : '确认交卷'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
