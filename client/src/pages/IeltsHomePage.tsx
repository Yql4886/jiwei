import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, Headphones, Mic, PenLine, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatDateTimeLabel } from '../lib/date';
import type { AttemptSummary, IeltsOverview } from '../types';
import { SkeletonRows } from '../components/Skeleton';
import IeltsTabs from '../components/IeltsTabs';
import { describeFailure } from '../lib/errors';

const KIND_LABELS: Record<string, string> = {
  'ielts-reading': '阅读',
  'ielts-listening': '听力',
  'ielts-writing': '写作',
  'ielts-speaking': '口语',
};

export default function IeltsHomePage() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState<IeltsOverview | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<AttemptSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.del(`/ielts/attempts/${pendingDelete.id}`);
      setAttempts((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      showToast('已删除这条练习记录');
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
      api.get<IeltsOverview>('/ielts'),
      api.get<{ attempts: AttemptSummary[] }>('/ielts/attempts?limit=10'),
    ])
      .then(([nextOverview, attemptData]) => {
        if (!alive) return;
        setOverview(nextOverview);
        setAttempts(attemptData.attempts);
      })
      .catch(() => {
        if (alive) showToast('雅思题库加载失败');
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
        <h1>雅思模考</h1>
        <p className="muted">
          题库为原创精简版：阅读与听力自动判分并换算 band，写作与口语给计时、范文与自评清单。
        </p>
      </section>

      {loading ? (
        <SkeletonRows count={3} />
      ) : overview ? (
        <>
          {/* 四科平级切换：每一科页面顶部都有同一条 tab，换科目不必回首页 */}
          <IeltsTabs />

          <section className="section">
            <div className="entry-group">
              <Link to="/english/ielts/reading" className="entry-row">
                <span className="entry-icon" aria-hidden="true">
                  <BookOpen size={18} />
                </span>
                <span className="entry-main">
                  <strong>阅读</strong>
                  <span>
                    {overview.reading.passageCount} 篇 · {overview.reading.questionCount} 题 ·{' '}
                    {overview.reading.durationMinutes} 分钟
                  </span>
                </span>
                <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
              </Link>
              <Link to="/english/ielts/listening" className="entry-row">
                <span className="entry-icon" aria-hidden="true">
                  <Headphones size={18} />
                </span>
                <span className="entry-main">
                  <strong>听力（文稿版）</strong>
                  <span>
                    {overview.listening.sectionCount} 节 · {overview.listening.questionCount} 题 ·{' '}
                    {overview.listening.durationMinutes} 分钟
                  </span>
                </span>
                <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
              </Link>
              <Link to="/english/ielts/writing" className="entry-row">
                <span className="entry-icon" aria-hidden="true">
                  <PenLine size={18} />
                </span>
                <span className="entry-main">
                  <strong>写作</strong>
                  <span>Task 1 图表 + Task 2 议论文 · 计时、字数、范文与自查</span>
                </span>
                <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
              </Link>
              <Link to="/english/ielts/speaking" className="entry-row">
                <span className="entry-icon" aria-hidden="true">
                  <Mic size={18} />
                </span>
                <span className="entry-main">
                  <strong>口语</strong>
                  <span>
                    {overview.speaking.part1Topics + overview.speaking.part3Topics} 个话题 ·{' '}
                    {overview.speaking.part2Cards} 张卡片 · 录音回放
                  </span>
                </span>
                <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2>题库说明</h2>
            </div>
            <div className="glass-card english-list">
              <div className="english-row">
                <span>阅读</span>
                <em>{overview.reading.note}</em>
              </div>
              <div className="english-row">
                <span>听力</span>
                <em>{overview.listening.note}</em>
              </div>
              <div className="english-row">
                <span>写作</span>
                <em>
                  {overview.writing.tasks
                    .map((task) => `Task ${task.part} ${task.minutes} 分钟 / ${task.minWords} 词`)
                    .join(' · ')}
                </em>
              </div>
            </div>
          </section>
        </>
      ) : null}

      <section className="section">
        <div className="section-head">
          <h2>练习记录</h2>
        </div>
        {attempts.length === 0 ? (
          <p className="muted">还没有记录，做完阅读或听力就会出现在这里。</p>
        ) : (
          <div className="run-list">
            {attempts.map((attempt) => (
              <div key={attempt.id} className="run-list-row">
                <Link to={`/english/ielts/attempt/${attempt.id}`} className="run-list-link">
                  <span className="run-list-icon">
                    <BookOpen size={18} />
                  </span>
                  <span className="grow">
                    <strong>
                      {KIND_LABELS[attempt.kind] ?? '练习'} · {attempt.paperTitle}
                    </strong>
                    <small>{formatDateTimeLabel(attempt.createdAt)}</small>
                  </span>
                  <span className="run-list-pace">
                    {attempt.band !== null
                      ? `Band ${attempt.band}`
                      : attempt.totalQuestions > 0
                        ? `${attempt.scorePercent}%`
                        : '已记录'}
                  </span>
                </Link>
                <button
                  className="icon-button danger"
                  aria-label="删除这条练习记录"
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
        title="删除练习记录"
        message={
          pendingDelete
            ? `确定删除「${KIND_LABELS[pendingDelete.kind] ?? '练习'} · ${pendingDelete.paperTitle}」这条记录吗？`
            : ''
        }
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
