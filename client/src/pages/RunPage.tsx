import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ChevronRight, Flame, Play, Timer } from 'lucide-react';
import BarChart from '../components/BarChart';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import { formatKm, formatPace, formatRunDuration } from '../lib/geo';
import { formatDateTimeLabel } from '../lib/date';
import { RUN_PLANS, planTotalSeconds } from '../lib/runPlans';
import type { RunSummary, RunningStats } from '../types';
import RunDraftCard from '../components/RunDraftCard';
import { SkeletonRows } from '../components/Skeleton';

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export default function RunPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<RunningStats | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      api.get<RunningStats>('/stats/running'),
      api.get<{ runs: RunSummary[]; total: number }>('/runs?limit=5'),
    ])
      .then(([nextStats, list]) => {
        if (!alive) return;
        setStats(nextStats);
        setRuns(list.runs);
        setTotal(list.total);
      })
      .catch(() => {
        if (alive) showToast('跑步数据加载失败');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  const bars = useMemo(
    () =>
      (stats?.weekDays ?? []).map((day, index) => ({
        label: WEEKDAY_LABELS[index] ?? '',
        value: Math.round(day.distanceMeters / 1000),
        title: `${day.date}：${formatKm(day.distanceMeters)} 公里 · ${day.runs} 次`,
      })),
    [stats]
  );

  return (
    <div className="page page-run">
      <section className="run-hero glass-card">
        <div className="run-hero-head">
          <div>
            <p className="eyebrow">本周跑量</p>
            <h1>
              {formatKm(stats?.weekDistanceMeters ?? 0)}
              <small> 公里</small>
            </h1>
          </div>
          <div className="run-hero-meta">
            <span>
              <Activity size={14} />
              {stats?.weekRuns ?? 0} 次
            </span>
            <span>
              <Timer size={14} />
              {formatRunDuration(stats?.weekDurationSeconds ?? 0)}
            </span>
          </div>
        </div>

        <div className="run-chart">
          <BarChart data={bars} />
        </div>
      </section>

      <section className="run-actions">
        <Link to="/run/live?plan=free" className="btn btn-primary btn-block btn-large">
          <Play size={18} fill="currentColor" />
          开始跑步
        </Link>
        <p className="muted run-hero-hint">
          累计 {formatKm(stats?.totalDistanceMeters ?? 0)} 公里 · {stats?.totalRuns ?? 0} 次
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>训练课程</h2>
        </div>
        <div className="entry-group">
          {RUN_PLANS.map((plan) => (
            <Link key={plan.id} to={`/run/live?plan=${plan.id}`} className="entry-row">
              <span className="entry-icon" aria-hidden="true">
                <Activity size={18} />
              </span>
              <span className="entry-main">
                <strong>{plan.name}</strong>
                <span>{plan.summary}</span>
                <span className="entry-meta">
                  {plan.stages.length > 0
                    ? `共 ${Math.round(planTotalSeconds(plan) / 60)} 分钟 · ${plan.stages.length} 个阶段`
                    : '不限时长'}
                </span>
              </span>
              <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        {/* 保存失败的轨迹必须在这里也能找到，否则用户回到首页就再也找不到它 */}
        <RunDraftCard />

        <div className="section-head">
          <h2>最近记录</h2>
          {total > runs.length && (
            <Link to="/run/history" className="section-link">
              全部 {total} 次
              <ChevronRight size={14} />
            </Link>
          )}
        </div>
        {loading ? (
          <SkeletonRows count={3} />
        ) : runs.length === 0 ? (
          <div className="empty-state glass-card">
            <p>还没有跑步记录，点上面的按钮开始第一次吧</p>
          </div>
        ) : (
          <div className="run-list">
            {runs.map((run) => (
              <Link key={run.id} to={`/run/${run.id}`} className="run-list-row">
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
      </section>
    </div>
  );
}
