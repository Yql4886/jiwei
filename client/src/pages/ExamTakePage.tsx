import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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

  /* 题号导航：当前题用 IntersectionObserver 跟踪，跳转用 scrollIntoView */
  const currentQuestionId = useCurrentQuestion(objectiveIds);
  const jumpToQuestion = useCallback((id: string) => {
    document.getElementById(`q-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);

  /* 交卷是提交类操作：必须有硬时限（60 秒）。
     答案已由 useStoredState 写在本机，所以任何终态都不会丢答案。 */
  const submitAttempt = useSubmit<ExamSubmitResult>(
    (signal) => {
      if (!paper) throw new Error('试卷还没加载');
      const writing = [
        translationText.trim() ? `【翻译】\n${translationText.trim()}` : '',
        writingText.trim() ? `【写作】\n${writingText.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');
      return api.post<ExamSubmitResult>(
        `/exams/${paper.id}/submit`,
        {
          answers,
          writing,
          durationSeconds: timer.elapsed,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        },
        { timeoutMs: 60_000, signal }
      );
    },
    { deadlineMs: 60_000 }
  );
  const submitting = submitAttempt.isPending;

  async function submit() {
    if (!paper) return;
    const outcome = await submitAttempt.run();
    if (outcome.ok && outcome.data) {
      if (habitId) void refresh();
      resetAnswers();
      resetDrafts();
      showToast(
        `已交卷：${outcome.data.attempt.correctCount}/${outcome.data.attempt.totalQuestions} 正确`,
        { variant: 'success' }
      );
      navigate(`/english/attempt/${outcome.data.attempt.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;
    const message =
      outcome.state === 'timeout'
        ? `交卷超时：服务器没在 ${submitAttempt.deadlineSeconds} 秒内确认。你的答案还在本机，可以直接重试。`
        : outcome.state === 'offline'
          ? '交卷失败：没有网络。你的答案还在本机，联网后重试即可。'
          : outcome.state === 'invalid'
            ? `交卷被拒绝：${outcome.message ?? '请检查答题内容'}`
            : '交卷失败：服务器内部错误，请稍后重试。你的答案还在本机。';
    showToast(message, { variant: 'danger' });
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
    <div className="page exam-page has-dock">
      <section className="exam-bar glass-card">
        <div className="exam-bar-info">
          <strong>{paper.title}</strong>
          {/* 倒计时每秒变一次，必须等宽数字，否则整行左右抖 */}
          <span className={`num${timer.remaining === 0 ? ' error-text' : ' muted'}`}>
            剩余 {formatClock(timer.remaining)} · 已答 {answered}/{objectiveIds.length}
          </span>
        </div>
      </section>

      {/* 67 题的关键导航：三态九宫格 + 一键跳到第一道未答 */}
      <QuestionNav
        ids={objectiveIds}
        answers={answers}
        currentId={currentQuestionId}
        onJump={jumpToQuestion}
      />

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
              <QuizQuestions items={items} answers={answers} onSelect={select} startNumber={start} idPrefix="q-" />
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
              <QuizQuestions items={items} answers={answers} onSelect={select} startNumber={start} idPrefix="q-" />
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
                      idPrefix="q-"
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

      <BottomSheet open={sheetOpen} title="确认交卷" onClose={() => setSheetOpen(false)} dismissOnOverlay={!submitting}>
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
