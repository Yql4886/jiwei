import type { RunSplit } from '../types';
import { formatClock, formatPace, paceColor } from '../lib/geo';

interface SplitListProps {
  splits: RunSplit[];
  compact?: boolean;
  emptyHint?: string;
}

/** 每公里分段：条形越长代表越快 */
export default function SplitList({
  splits,
  compact = false,
  emptyHint = '跑满 1 公里后自动记一段',
}: SplitListProps) {
  if (splits.length === 0) return <p className="muted">{emptyHint}</p>;

  const paces = splits.map((split) => split.durationSeconds / (split.distanceMeters / 1000));
  const slowest = Math.max(...paces);
  const average = paces.reduce((sum, pace) => sum + pace, 0) / paces.length;
  const rows = compact ? splits.slice(-4) : splits;

  return (
    <div className="split-list">
      {rows.map((split) => {
        const pace = split.durationSeconds / (split.distanceMeters / 1000);
        const width = slowest > 0 ? Math.max(12, (slowest / pace) * 100) : 100;
        const full = split.distanceMeters >= 1000;
        return (
          <div
            className="split-row"
            key={split.seq}
            title={`${formatPace(pace)} / 公里 · 用时 ${formatClock(split.durationSeconds)}`}
          >
            <span className="split-name">
              {full ? `第 ${split.seq} 公里` : `${(split.distanceMeters / 1000).toFixed(2)} 公里`}
            </span>
            <span className="split-bar">
              <i style={{ width: `${width}%`, background: paceColor(pace, average) }} />
            </span>
            <strong>{formatPace(pace)}</strong>
          </div>
        );
      })}
    </div>
  );
}
