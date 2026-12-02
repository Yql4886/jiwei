import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RotateCcw, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import QuestionReview from '../components/QuestionReview';
import { PaperReviewList, PaperScoreGrid } from '../components/IeltsPaperResult';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatClock, formatRunDuration } from '../lib/geo';
import { formatDateTimeLabel } from '../lib/date';
import { wordCount } from '../lib/text';
import type { AttemptFull, IeltsPaperItemResult, QuestionDetail } from '../types';
import { SkeletonPage } from '../components/Skeleton';
import { describeFailure } from '../lib/errors';

/* 真题（页面镜像）的判分明细与结构化题目的明细形状不同：前者按题号，后者按题目 id */
function isPaperItem(value: unknown): value is IeltsPaperItemResult {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.no === 'number' && Array.isArray(item.answers) && typeof item.yours === 'string';
}

const PAPER_ID = /^book-\d{1,2}-test-\d+$/;

const KIND_LABELS: Record<string, string> = {
  'ielts-reading': '雅思阅读',
  'ielts-listening': '雅思听力',
  'ielts-writing': '雅思写作',
  'ielts-speaking': '雅思口语',
};

/* 与模考成绩页保持一致的操作：成绩页都能直接再练一次 */
const KIND_ROUTES: Record<string, string> = {
  'ielts-reading': '/english/ielts/reading',
  'ielts-listening': '/english/ielts/listening',
  'ielts-writing': '/english/ielts/writing',
  'ielts-speaking': '/english/ielts/speaking',
};

export default function IeltsAttemptPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [attempt, setAttempt] = useState<AttemptFull | null>(null);
  const [questions, setQuestions] = useState<QuestionDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const paperItems = useMemo(
    () => ((attempt?.detail ?? []) as unknown[]).filter(isPaperItem),
    [attempt]
  );
  const isPaper = paperItems.length > 0;
  /* 练习卷不判分：明细里没有正确答案，页面就不能说"做错了" */
  const practice = isPaper && paperItems.every((item) => item.answers.length === 0);
  const retryTo =
    isPaper && PAPER_ID.test(attempt?.paperId ?? '')
      ? `/english/ielts/listening/paper/${attempt?.paperId}`
      : (KIND_ROUTES[attempt?.kind ?? ''] ?? '/english/ielts');

  async function remove() {
    setDeleting(true);
    try {
      await api.del(`/ielts/attempts/${id}`);
      showToast('已删除');
      navigate('/english/ielts', { replace: true });
    } catch (error) {
      showToast(describeFailure(error, '删除'), { variant: 'danger' });
      setDeleting(false);
    }
  }

  useEffect(() => {
    let alive = true;
    void api
      .get<{ attempt: AttemptFull; reviewQuestions: QuestionDetail[] }>(`/ielts/attempts/${id}`)
      .then((data) => {
        if (!alive) return;
        setAttempt(data.attempt);
        setQuestions(data.reviewQuestions);
      })
      .catch(() => {
        if (alive) showToast('记录不存在');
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
          <p>找不到这条记录</p>
          <Link to="/english/ielts" className="btn btn-primary">
            回到雅思模考
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="glass-card run-detail-head">
        <h1>{KIND_LABELS[attempt.kind] ?? '雅思练习'}</h1>
        <p className="muted">
          {formatDateTimeLabel(attempt.createdAt)} · 用时{' '}
          <span className="num">{formatRunDuration(attempt.durationSeconds)}</span>
        </p>
      </section>

      {/* 与模考成绩页共用同一套 score-card 结构，两页视觉一致 */}
      <section className="score-card glass-card">
        <div className="score-main">
          {attempt.band !== null ? (
            <>
              <strong className="num">Band {attempt.band}</strong>
              <span>
                答对 <span className="num">{attempt.correctCount}/{attempt.totalQuestions}</span>
                （原始分 <span className="num">{attempt.scorePercent}%</span>）
              </span>
            </>
          ) : attempt.totalQuestions > 0 ? (
            <>
              <strong className="num">{attempt.scorePercent}%</strong>
              <span>
                答对 <span className="num">{attempt.correctCount}/{attempt.totalQuestions}</span>
              </span>
            </>
          ) : (
            <>
              <strong className="num">{formatClock(attempt.durationSeconds)}</strong>
              <span>本次为自评练习，无自动评分</span>
            </>
          )}
        </div>
        <div className="score-actions">
          <Link to={retryTo} className="btn btn-secondary btn-small">
            <RotateCcw size={15} aria-hidden="true" />
            {isPaper ? '再做这套' : '再练一次'}
          </Link>
        </div>
      </section>

      {isPaper ? (
        <section className="section">
          <div className="section-head">
            <h2>{practice ? '我提交的答案' : '逐题明细'}</h2>
            <span className="muted">{paperItems.length} 题</span>
          </div>
          <PaperScoreGrid items={paperItems} practice={practice} />
          <PaperReviewList items={paperItems} practice={practice} />
          <p className="field-hint">
            想对照原卷复习，点上面的「再做这套」回到这套题（答题卡会重新开始）。
          </p>
        </section>
      ) : (
        questions.length > 0 && <QuestionReview questions={questions} detail={attempt.detail} />
      )}

      {attempt.kind === 'ielts-writing' && (
        <section className="section">
          <div className="section-head">
            <h2>我的作文</h2>
            <span className="muted">{wordCount(attempt.writing)} 词</span>
          </div>
          <div className="glass-card essay-card">
            <p className="essay-body">{attempt.writing || '（没有内容）'}</p>
            <p className="muted">对照写作页里的范文与自查清单给自己打分。</p>
          </div>
        </section>
      )}

      {attempt.kind === 'ielts-speaking' && (
        <section className="section">
          <div className="glass-card essay-card">
            <p className="essay-label">题目</p>
            <p className="essay-body">{attempt.paperTitle}</p>
            <p className="muted">录音只保存在浏览器里，回放录音请到口语练习页。</p>
          </div>
        </section>
      )}

      <button className="btn btn-danger btn-block" onClick={() => setConfirmOpen(true)} disabled={deleting} aria-busy={deleting}>
        <Trash2 size={18} aria-hidden="true" />
        {deleting ? '删除中…' : '删除这条记录'}
      </button>

      <Link to="/english/ielts" className="btn btn-ghost btn-block">
        返回雅思
      </Link>

      <ConfirmDialog
        open={confirmOpen}
        title="删除练习记录"
        message="删除后这次练习的作答明细与成绩都会消失，无法撤销。"
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
