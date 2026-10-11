import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RotateCcw, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import QuestionReview from '../components/QuestionReview';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatRunDuration } from '../lib/geo';
import { formatDateTimeLabel } from '../lib/date';
import { wordCount } from '../lib/text';
import type { AttemptFull, ExamReview, QuestionDetail } from '../types';
import { SkeletonPage } from '../components/Skeleton';
import PageBack from '../components/PageBack';
import { describeFailure } from '../lib/errors';

/** 交卷时把翻译与写作合并存进 writing 字段，回看时再拆开 */
function splitWriting(raw: string): { translation: string; writing: string } {
  const hasTranslation = raw.includes('【翻译】');
  const hasWriting = raw.includes('【写作】');
  if (!hasTranslation && !hasWriting) return { translation: '', writing: raw.trim() };

  let translation = '';
  let writing = '';
  if (hasTranslation) {
    translation = raw
      .split('【翻译】')[1]
      .split('【写作】')[0]
      .trim();
  }
  if (hasWriting) {
    writing = raw.split('【写作】')[1].trim();
  }
  return { translation, writing };
}

export default function AttemptResultPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [attempt, setAttempt] = useState<AttemptFull | null>(null);
  const [review, setReview] = useState<ExamReview | null>(null);
  const [questions, setQuestions] = useState<QuestionDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function remove() {
    setDeleting(true);
    try {
      await api.del(`/exams/attempts/${id}`);
      showToast('已删除');
      navigate('/english/exam', { replace: true });
    } catch (error) {
      showToast(describeFailure(error, '删除'), { variant: 'danger' });
      setDeleting(false);
    }
  }

  useEffect(() => {
    let alive = true;
    void api
      .get<{ attempt: AttemptFull; review: ExamReview | null; questions: QuestionDetail[] }>(
        `/exams/attempts/${id}`
      )
      .then((data) => {
        if (!alive) return;
        setAttempt(data.attempt);
        setReview(data.review);
        setQuestions(data.questions);
      })
      .catch(() => {
        if (alive) showToast('成绩记录不存在');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, showToast]);

  if (loading) return <SkeletonPage cards={1} />;
  if (!attempt) {
    return (
      <div className="page">
        <div className="empty-state glass-card">
          <p>找不到这份成绩</p>
          <Link to="/english/exam" className="btn btn-primary">
            回到模考列表
          </Link>
        </div>
      </div>
    );
  }

  const mine = splitWriting(attempt.writing);

  return (
    <div className="page">
      <section className="glass-card run-detail-head">
        <PageBack fallbackTo="/english/exam" label="模考" />
        <h1>{attempt.paperTitle}</h1>
        <p className="muted">
          {formatDateTimeLabel(attempt.createdAt)} · 用时{' '}
          <span className="num">{formatRunDuration(attempt.durationSeconds)}</span>
        </p>
      </section>

      <section className="score-card glass-card">
        <div className="score-main">
          <strong className="num">{attempt.scorePercent}%</strong>
          <span>
            客观题 <span className="num">{attempt.correctCount}/{attempt.totalQuestions}</span> 正确
          </span>
        </div>
        <div className="score-actions">
          <Link to={`/english/exam/${attempt.paperId}`} className="btn btn-secondary btn-small">
            <RotateCcw size={15} aria-hidden="true" />
            再考一次
          </Link>
        </div>
      </section>

      {questions.length > 0 && (
        <QuestionReview questions={questions} detail={attempt.detail} />
      )}

      {review?.translation && (
        <section className="section">
          <div className="section-head">
            <h2>翻译</h2>
            <span className="muted">{wordCount(mine.translation)} 词</span>
          </div>
          <div className="glass-card essay-card">
            <p className="essay-label">我的译文</p>
            <p className="essay-body">{mine.translation || '（未作答）'}</p>
            <p className="essay-label">参考译文</p>
            <p className="essay-body reference">{review.translation.reference}</p>
            <p className="essay-label">采分点</p>
            <ul className="essay-list">
              {review.translation.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {review?.writing && (
        <section className="section">
          <div className="section-head">
            <h2>写作</h2>
            <span className="muted">
              {wordCount(mine.writing)} 词（要求 {review.writing.minWords}+）
            </span>
          </div>
          <div className="glass-card essay-card">
            <p className="essay-label">我的作文</p>
            <p className="essay-body">{mine.writing || '（未作答）'}</p>
            <p className="essay-label">参考范文</p>
            <p className="essay-body reference">{review.writing.reference}</p>
            <p className="essay-label">自查清单</p>
            <ul className="essay-list">
              {review.writing.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <button className="btn btn-danger btn-block" onClick={() => setConfirmOpen(true)} disabled={deleting}>
        <Trash2 size={18} />
        {deleting ? '删除中…' : '删除这份成绩'}
      </button>

      <Link to="/english/exam" className="btn btn-ghost btn-block">
        返回模考列表
      </Link>

      <ConfirmDialog
        open={confirmOpen}
        title="删除模考成绩"
        message="删除后这份成绩与逐题明细都会消失，无法撤销。"
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
