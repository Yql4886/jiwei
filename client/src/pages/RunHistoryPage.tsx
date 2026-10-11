import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Flame } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatKm, formatPace, formatRunDuration } from '../lib/geo';
import { formatDateTimeLabel } from '../lib/date';
import type { RunSummary, RunningStats } from '../types';
import RunDraftCard from '../components/RunDraftCard';
import { SkeletonRows } from '../components/Skeleton';

export default function RunHistoryPage() {
  const { showToast } = useToast();
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [stats, setStats] = useState<RunningStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      api.get<{ runs: RunSummary[]; total: number }>('/runs?limit=100'),
      api.get<RunningStats>('/stats/running'),
    ])
      .then(([list, nextStats]) => {
        if (!alive) return;
        setRuns(list.runs);
        setStats(nextStats);
      })
      .catch(() => {
        if (alive) showToast('记录加载失败');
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
        <Link to="/run" className="run-back">
          <ArrowLeft size={16} />
          跑步
        </Link>
        <h1>全部记录</h1>
        <p className="muted">
          共 {stats?.totalRuns ?? 0} 次 · 累计 {formatKm(stats?.totalDistanceMeters ?? 0)} 公里 ·{' '}
          {formatRunDuration(stats?.totalDurationSeconds ?? 0)}
        </p>
      </section>

      {/* 保存失败的轨迹在这里也能找到（原来只在实时页的未开始分支） */}
      <RunDraftCard />

      {loading ? (
        <SkeletonRows count={3} />
      ) : runs.length === 0 ? (
        <div className="empty-state glass-card">
          <p>还没有跑步记录</p>
          <Link to="/run/live?plan=free" className="btn btn-primary">
            开始第一次跑步
          </Link>
        </div>
      ) : (
        <div className="run-list">
          {runs.map((run) => (
            <Link key={run.id} to={`/run/${run.id}`} className="run-list-row glass-card">
              <span className="run-list-icon">
                <Flame size={18} />
              </span>
              <span className="grow">
                <strong>{formatKm(run.distanceMeters)} 公里</strong>
                <small>
                  {formatDateTimeLabel(run.startedAt)} · {formatRunDuration(run.durationSeconds)}
                  {run.habitName ? ` · ${run.habitName}` : ''}
                </small>
              </span>
              <span className="run-list-pace">{formatPace(run.avgPaceSeconds)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
