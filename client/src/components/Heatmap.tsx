import type { HeatmapDay } from '../types';
import { weekdayNames } from '../lib/date';

interface HeatmapProps {
  days: HeatmapDay[];
  monthLabel: string;
}

export default function Heatmap({ days, monthLabel }: HeatmapProps) {
  const maxCheckins = Math.max(1, ...days.map((d) => d.checkins));
  const maxFocus = Math.max(1, ...days.map((d) => d.focusMinutes));
  const first = days[0];
  const firstDow = first ? new Date(`${first.date}T00:00:00`).getDay() : 0;

  return (
    <div className="heatmap">
      <div className="heatmap-weekdays">
        {weekdayNames().map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="heatmap-grid">
        {Array.from({ length: firstDow }).map((_, i) => (
          <span key={`empty-${i}`} className="heatmap-cell empty" />
        ))}
        {days.map((day) => {
          const intensity = Math.max(day.checkins / maxCheckins, day.focusMinutes / maxFocus);
          const level = intensity <= 0 ? 0 : intensity < 0.4 ? 1 : intensity < 0.8 ? 2 : 3;
          return (
            <span
              key={day.date}
              className={`heatmap-cell level-${level}`}
              title={`${day.date}：打卡 ${day.checkins} 次，专注 ${day.focusMinutes} 分钟`}
            />
          );
        })}
      </div>
      <div className="heatmap-legend">
        <span>{monthLabel}</span>
        <div className="heatmap-scale">
          <span>少</span>
          <span className="heatmap-cell level-0" />
          <span className="heatmap-cell level-1" />
          <span className="heatmap-cell level-2" />
          <span className="heatmap-cell level-3" />
          <span>多</span>
        </div>
      </div>
    </div>
  );
}

