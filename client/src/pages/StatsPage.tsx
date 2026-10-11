import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import BarChart from '../components/BarChart';
import Heatmap from '../components/Heatmap';
import ProgressRing from '../components/ProgressRing';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { formatDuration, monthString } from '../lib/date';
import type { FocusSummary, HeatmapDay } from '../types';

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function StatsPage() {
  const { habits } = useHabits();
  const [focus, setFocus] = useState<FocusSummary | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapDay[]>([]);
  const [month, setMonth] = useState(monthString());

  // 习惯与打卡统计直接用全局状态，避免再拉一遍 /stats/summary
  useEffect(() => {
    let alive = true;
    void api
      .get<FocusSummary>('/stats/focus')
      .then((data) => {
        if (alive) setFocus(data);
      })
      .catch(() => {
        if (alive) setFocus(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ month: string; days: HeatmapDay[] }>(`/stats/heatmap?month=${month}`)
      .then((data) => {
        if (alive) setHeatmap(data.days);
      })
      .catch(() => {
        if (alive) setHeatmap([]);
      });
    return () => {
      alive = false;
    };
  }, [month]);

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

  return (
    <div className="page">
      <section className="stats-cards">
        <div className="stat-card glass-card">
          <span>今日专注</span>
          <strong>{formatDuration(focus?.todayMinutes ?? 0)}</strong>
        </div>
        <div className="stat-card glass-card">
          <span>本周专注</span>
          <strong>{formatDuration(focus?.weekMinutes ?? 0)}</strong>
        </div>
        <div className="stat-card glass-card">
          <span>累计专注</span>
          <strong>{formatDuration(focus?.totalMinutes ?? 0)}</strong>
        </div>
        <div className="stat-card glass-card">
          <span>累计打卡</span>
          <strong>{totalCheckins} 次</strong>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>月度热力图</h2>
          <div className="month-nav">
            <button className="icon-button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="上一月">
              <ChevronLeft size={18} />
            </button>
            <span>{month}</span>
            <button className="icon-button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="下一月">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="glass-card heatmap-card">
          <Heatmap days={heatmap} monthLabel={month} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>本周进度</h2>
        </div>
        <div className="ring-grid">
          {habits.map((habit) => {
            const progress =
              habit.stats.weekTarget > 0 ? habit.stats.weekCount / habit.stats.weekTarget : 0;
            return (
              <div key={habit.id} className="ring-card glass-card">
                <ProgressRing size={76} stroke={6} progress={progress}>
                  <span className="ring-emoji">{habit.icon}</span>
                </ProgressRing>
                <span className="ring-name">{habit.name}</span>
                <span className="ring-value">
                  {habit.stats.weekCount}/{habit.stats.weekTarget}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>每周专注</h2>
        </div>
        <div className="glass-card chart-card">
          <BarChart data={bars} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>连续记录</h2>
        </div>
        <div className="streak-list">
          {streaks.map((habit) => (
            <div key={habit.id} className="streak-row glass-card">
              <span className="habit-icon">{habit.icon}</span>
              <span className="habit-name">{habit.name}</span>
              <strong>{habit.stats.streak} 天</strong>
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
