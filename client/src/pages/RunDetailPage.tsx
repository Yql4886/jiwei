import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import RouteMap from '../components/RouteMap';
import SplitList from '../components/SplitList';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatClock, formatKm, formatPace, formatRunDuration } from '../lib/geo';
import { findPlan } from '../lib/runPlans';
import { formatDateTimeLabel } from '../lib/date';
import type { RunDetail } from '../types';
import { SkeletonPage } from '../components/Skeleton';
import PageBack from '../components/PageBack';
import { describeFailure } from '../lib/errors';

export default function RunDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [run, setRun] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ run: RunDetail }>(`/runs/${id}`)
      .then((data) => {
        if (alive) setRun(data.run);
      })
      .catch(() => {
        if (alive) showToast('记录不存在或已被删除');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, showToast]);

  async function remove() {
    if (!run) return;
    setDeleting(true);
    try {
      await api.del(`/runs/${run.id}`);
      showToast('已删除');
      navigate('/run', { replace: true });
    } catch (error) {
      showToast(describeFailure(error, '删除'), { variant: 'danger' });
      setDeleting(false);
    }
  }

  if (loading) return <SkeletonPage cards={1} />;
  if (!run) {
    return (
      <div className="page">
        <div className="empty-state glass-card">
          <p>找不到这条记录</p>
          <Link to="/run" className="btn btn-primary">
            回到跑步
          </Link>
        </div>
      </div>
    );
  }

  const plan = findPlan(run.planId);

  return (
    <div className="page">
      <section className="glass-card run-detail-head">
        <PageBack fallbackTo="/run" label="跑步" />
        <h1>{plan.id === 'free' ? '自由跑' : plan.name}</h1>
        <p className="muted">
          {formatDateTimeLabel(run.startedAt)} 开始 · 用时 {formatRunDuration(run.durationSeconds)}
          {run.habitName ? ` · 已打卡「${run.habitName}」` : ''}
        </p>
      </section>

      <section className="run-metrics">
        <div className="run-metric glass-card">
          <span>距离</span>
          <strong>{formatKm(run.distanceMeters)}</strong>
          <small>公里</small>
        </div>
        <div className="run-metric glass-card">
          <span>时长</span>
          <strong>{formatClock(run.durationSeconds)}</strong>
          <small>时:分:秒</small>
        </div>
        <div className="run-metric glass-card">
          <span>平均配速</span>
          <strong>{formatPace(run.avgPaceSeconds)}</strong>
          <small>每公里</small>
        </div>
        <div className="run-metric glass-card">
          <span>最快分段</span>
          <strong>{formatPace(run.bestPaceSeconds)}</strong>
          <small>每公里</small>
        </div>
        <div className="run-metric glass-card">
          <span>消耗</span>
          <strong>{run.calories}</strong>
          <small>千卡（估算）</small>
        </div>
        <div className="run-metric glass-card">
          <span>分段</span>
          <strong>{run.splits.length}</strong>
          <small>段</small>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>轨迹</h2>
          <span className="muted">
            {run.points.length > 0 ? `${run.points.length} 个轨迹点` : '无轨迹数据'}
          </span>
        </div>
        <div className="glass-card run-map-card">
          <RouteMap points={run.points} height={220} referencePace={run.avgPaceSeconds} />
          {run.points.length >= 2 && (
            /* 图例必须带线型样例：三档的明度几乎相同，只靠颜色分辨不了 */
            <div className="route-legend">
              <span>
                <i className="legend-line legend-fast" />
                快于平均
              </span>
              <span>
                <i className="legend-line legend-steady" />
                接近平均
              </span>
              <span>
                <i className="legend-line legend-slow" />
                慢于平均（虚线）
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>分段配速</h2>
        </div>
        <div className="glass-card split-card">
          <SplitList splits={run.splits} emptyHint="这次跑步没有分段数据" />
        </div>
      </section>

      <button className="btn btn-danger btn-block" onClick={() => setConfirmOpen(true)} disabled={deleting}>
        <Trash2 size={18} />
        {deleting ? '删除中…' : '删除这次记录'}
      </button>

      <ConfirmDialog
        open={confirmOpen}
        title="删除跑步记录"
        message="这次跑步的轨迹与分段会一并删除，无法撤销。"
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
