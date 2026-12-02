import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardList, Clock, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatRunDuration } from '../lib/geo';
import { formatDateTimeLabel } from '../lib/date';
import type { AttemptSummary, ExamListItem } from '../types';
import { SkeletonRows } from '../components/Skeleton';
import { describeFailure } from '../lib/errors';

const TYPE_LABELS: Record<string, string> = {
  cet4: '四级',
  cet6: '六级',
  kaoyan: '考研',
  gaokao: '高考',
};

export default function ExamListPage() {
  const { showToast } = useToast();
  const [papers, setPapers] = useState<ExamListItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<AttemptSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.del(`/exams/attempts/${pendingDelete.id}`);
      setAttempts((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast('已删除这份成绩');
      setPendingDelete(null);
    } catch (error) {
      showToast(describeFailure(error, '删除'), { variant: 'danger' });
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    let alive = true;
    void Promise.all([
      api.get<{ papers: ExamListItem[] }>('/exams'),
      api.get<{ attempts: AttemptSummary[] }>('/exams/attempts?limit=10'),
    ])
      .then(([paperData, attemptData]) => {
        if (!alive) return;
        setPapers(paperData.papers);
        setAttempts(attemptData.attempts);
      })
      .catch(() => {
        if (alive) showToast('模考数据加载失败');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  return (
    <div className="page">
      <section className="glass-card run-detail-head">
        <h1>英语模考</h1>
        <p className="muted">四套卷子均为原创题：词汇语法、完形、阅读自动判分，翻译与写作给范文与自查清单。</p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>选择试卷</h2>
        </div>
        {loading ? (
          <SkeletonRows count={3} />
        ) : (
          <div className="entry-group">
            {papers.map((paper) => (
              <Link key={paper.id} to={`/english/exam/${paper.id}`} className="entry-row">
                <span className="entry-icon" aria-hidden="true">
                  <ClipboardList size={18} />
                </span>
                <span className="entry-main">
                  <span className="exam-tag">{TYPE_LABELS[paper.type] ?? paper.type}</span>
                  <strong>{paper.title}</strong>
                  <span className="exam-meta">
                    <ClipboardList size={14} />
                    {paper.totalQuestions} 道客观题
                    <Clock size={14} />
                    {paper.durationMinutes} 分钟
                  </span>
                  <span className="entry-meta">
                    {paper.sections.map((section) => section.title).join(' · ')}
                  </span>
                </span>
                <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>历史成绩</h2>
        </div>
        {attempts.length === 0 ? (
          <p className="muted">还没有记录，做完一套就会出现在这里。</p>
        ) : (
          <div className="run-list">
            {attempts.map((attempt) => (
              <div key={attempt.id} className="run-list-row">
                <Link to={`/english/attempt/${attempt.id}`} className="run-list-link">
                  <span className="run-list-icon">
                    <ClipboardList size={18} />
                  </span>
                  <span className="grow">
                    <strong>{attempt.paperTitle}</strong>
                    <small>
                      {formatDateTimeLabel(attempt.createdAt)} · 用时{' '}
                      {formatRunDuration(attempt.durationSeconds)}
                    </small>
                  </span>
                  <span className="run-list-pace">{attempt.scorePercent}%</span>
                </Link>
                <button
                  className="icon-button danger"
                  aria-label="删除这份成绩"
                  onClick={() => setPendingDelete(attempt)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除模考成绩"
        message={pendingDelete ? `确定删除「${pendingDelete.paperTitle}」这份成绩吗？` : ''}
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
