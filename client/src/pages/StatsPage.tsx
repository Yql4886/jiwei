import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import BarChart from '../components/BarChart';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import HabitIcon from '../components/HabitIcon';
import Heatmap from '../components/Heatmap';
import InlineBanner from '../components/InlineBanner';
import { SkeletonHeatmap, SkeletonStats } from '../components/Skeleton';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { formatDuration, localDateString, monthString } from '../lib/date';
import type { FocusSummary, Habit, HeatmapDay } from '../types';

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** 无数据一律显示 --，绝不出现 NaN / undefined / Infinity（方案 §4.6） */
function minutesLabel(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '--';
  return formatDuration(value);
}

/** 三种连续记录算法不同，标签也要不同，否则用户会以为算错了 */
function streakLabel(habit: Habit): string {
  if (habit.frequencyType === 'weekly') return `${habit.stats.streak} 周达标`;
  if (habit.frequencyType === 'weekdays') return `${habit.stats.streak} 周`;
  return `${habit.stats.streak} 天`;
}

export default function StatsPage() {
  const { habits } = useHabits();
  const [focus, setFocus] = useState<FocusSummary | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapDay[]>([]);
  const [pendingFocus, setPendingFocus] = useState(true);
  const [pendingHeatmap, setPendingHeatmap] = useState(true);
  const [focusError, setFocusError] = useState(false);
  const [heatmapError, setHeatmapError] = useState(false);
  const [month, setMonth] = useState(monthString());

  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  const loadFocus = useCallback(async () => {
    setPendingFocus(true);
    try {
      const data = await api.get<FocusSummary>('/stats/focus');
      setFocus(data);
      setFocusError(false);
    } catch {
      /* 失败绝不允许渲染成 0：保留上次成功的数据，并明确告知这次没刷新到 */
      setFocusError(true);
    } finally {
      setPendingFocus(false);
    }
  }, []);

  const loadHeatmap = useCallback(async (target: string) => {
    setPendingHeatmap(true);
    try {
      const data = await api.get<{ month: string; days: HeatmapDay[] }>(
        `/stats/heatmap?month=${target}`
      );
      setHeatmap(data.days);
      setHeatmapError(false);
    } catch {
      setHeatmapError(true);
    } finally {
      setPendingHeatmap(false);
    }
  }, []);

  useEffect(() => {
    void loadFocus();
  }, [loadFocus]);

  useEffect(() => {
    void loadHeatmap(month);
  }, [month, loadHeatmap]);

  const totalCheckins = useMemo(
    () => habits.reduce((sum, h) => sum + h.stats.totalCheckins, 0),
    [habits]
  );

  const bars = useMemo(() => {
    const weeks = focus?.perWeek ?? [];
    return weeks.map((w) => ({
      label: w.monday.slice(5).replace('-', '/'),
      value: w.minutes,
      title: `${w.monday} 起，专注 ${w.minutes} 分钟`,
    }));
  }, [focus]);

  const streaks = useMemo(
    () => habits.filter((h) => h.stats.streak > 0).sort((a, b) => b.stats.streak - a.stats.streak),
    [habits]
  );

  const monthIsEmpty =
    heatmap.length > 0 && heatmap.every((d) => d.checkins === 0 && d.focusMinutes === 0);

  return (
    <div className="page page-stats">
      <section className="section">
        <div className="section-head">
          <h2>专注时长</h2>
        </div>

        {focus === null && pendingFocus ? (
          <SkeletonStats count={3} />
        ) : focus === null ? (
          <ErrorState
            kind={offline ? 'offline' : 'server'}
            title="专注统计没能加载"
            message={
              offline
                ? '当前没有网络，读不到专注统计。'
                : '读取专注统计时出错，可以重试。'
            }
            hint="已记录在本机的专注时长不会因此丢失。"
            onRetry={() => void loadFocus()}
          />
        ) : (
          <>
            {focusError && (
              <InlineBanner variant="warn" title="这次没能刷新">
                正在显示上次成功读取的数据。恢复网络后可以点重试。
              </InlineBanner>
            )}
            <div className="stat-group">
              <div className="stat-card">
                <span>今日专注</span>
                <strong className="num">{minutesLabel(focus.todayMinutes)}</strong>
              </div>
              <div className="stat-card">
                <span>本周专注</span>
                <strong className="num">{minutesLabel(focus.weekMinutes)}</strong>
              </div>
              <div className="stat-card">
                <span>累计专注</span>
                <strong className="num">{minutesLabel(focus.totalMinutes)}</strong>
              </div>
              <div className="stat-card">
                <span>累计打卡</span>
                <strong className="num">{totalCheckins} 次</strong>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>月度热力图</h2>
          <div className="month-nav">
            <button
              className="icon-button"
              onClick={() => setMonth(shiftMonth(month, -1))}
              aria-label="上一月"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="num">{month}</span>
            <button
              className="icon-button"
              onClick={() => setMonth(shiftMonth(month, 1))}
              aria-label="下一月"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {pendingHeatmap && heatmap.length === 0 ? (
          <div className="glass-card heatmap-card">
            <SkeletonHeatmap />
          </div>
        ) : heatmapError && heatmap.length === 0 ? (
          <ErrorState
            kind={offline ? 'offline' : 'server'}
            title="热力图没能加载"
            message={offline ? '当前没有网络，读不到这个月的记录。' : '读取热力图时出错，可以重试。'}
            onRetry={() => void loadHeatmap(month)}
          />
        ) : monthIsEmpty ? (
          <EmptyState
            title="这个月还没有记录"
            description="完成一次打卡或一轮专注，这一天就会在这张热力图上亮起来。"
          />
        ) : (
          <div className="glass-card heatmap-card">
            {heatmapError && (
              <InlineBanner variant="warn" title="这次没能刷新">
                正在显示上次读取的数据。
              </InlineBanner>
            )}
            <Heatmap days={heatmap} monthLabel={month} today={localDateString()} />
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>本周进度</h2>
        </div>
        {habits.length === 0 ? (
          <p className="muted">还没有习惯。创建习惯后，这里会显示每周完成进度。</p>
        ) : (
          <div className="progress-list glass-card">
            {habits.map((habit) => {
              const target = Math.max(habit.stats.weekTarget, 1);
              const percent = Math.min(100, Math.round((habit.stats.weekCount / target) * 100));
              return (
                <div key={habit.id} className="progress-row">
                  <span className="progress-row-icon" aria-hidden="true">
                    <HabitIcon icon={habit.icon} size={18} />
                  </span>
                  <span className="progress-row-main">
                    <span className="progress-row-name">{habit.name}</span>
                    <span
                      className="progress-bar"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={habit.stats.weekTarget}
                      aria-valuenow={habit.stats.weekCount}
                      aria-label={`${habit.name} 本周 ${habit.stats.weekCount} / ${habit.stats.weekTarget}`}
                    >
                      <span style={{ width: `${percent}%` }} />
                    </span>
                  </span>
                  <span className="progress-row-value num">
                    {habit.stats.weekCount}/{habit.stats.weekTarget}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>每周专注</h2>
        </div>
        <div className="glass-card chart-card">
          {pendingFocus && !focus ? <SkeletonStats count={1} /> : <BarChart data={bars} />}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>连续记录</h2>
        </div>
        <p className="state-hint" style={{ textAlign: 'left', maxWidth: 'none' }}>
          三种频率的算法不同：<b>每天</b> 记连续自然日；<b>每周达标 N 次</b> 记连续达标周数（本周还没达标不算中断）；<b>指定星期</b> 记连续完成周数。
        </p>
        <div className="streak-list">
          {streaks.map((habit) => (
            <div key={habit.id} className="streak-row glass-card">
              <span className="habit-icon" aria-hidden="true">
                <HabitIcon icon={habit.icon} />
              </span>
              <span className="habit-name">{habit.name}</span>
              <strong className="num">{streakLabel(habit)}</strong>
            </div>
          ))}
          {habits.length > 0 && streaks.length === 0 && (
            <p className="muted">还没有连续记录，从今天开始打卡吧。</p>
          )}
        </div>
      </section>
    </div>
  );
}
