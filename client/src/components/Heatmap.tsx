import { useMemo, useRef, useState } from 'react';
import type { HeatmapDay } from '../types';
import { weekdayNames } from '../lib/date';

interface HeatmapProps {
  days: HeatmapDay[];
  monthLabel: string;
  /** 今天（YYYY-MM-DD）：只有它允许用晨光橙标出（方案 §6.5） */
  today?: string;
}

/** 0 = 无记录，1–4 = 四档强度（共 5 档，方案 §4.6） */
function levelOf(intensity: number): number {
  if (intensity <= 0) return 0;
  if (intensity < 0.25) return 1;
  if (intensity < 0.5) return 2;
  if (intensity < 0.75) return 3;
  return 4;
}

function heatLabel(day: HeatmapDay): string {
  const dateText = `${Number(day.date.slice(5, 7))}月${Number(day.date.slice(8, 10))}日`;
  if (day.checkins === 0 && day.focusMinutes === 0) return `${dateText}，无记录`;
  return `${dateText}，打卡 ${day.checkins} 次，专注 ${day.focusMinutes} 分钟`;
}

/**
 * 月度热力图。
 *
 * 改造点（方案 §4.6 / §6.12）：
 * - 3 档 → 5 档
 * - 每格有 aria-label；原来信息只放在 title 里（触屏没有 hover，读屏也读不到）
 * - 提供「列表视图」作为等价文本，方向键可逐格移动
 */
export default function Heatmap({ days, monthLabel, today }: HeatmapProps) {
  const [listView, setListView] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const cellRefs = useRef<(HTMLElement | null)[]>([]);

  const { cells, active } = useMemo(() => {
    const maxCheckins = Math.max(1, ...days.map((d) => d.checkins));
    const maxFocus = Math.max(1, ...days.map((d) => d.focusMinutes));
    const mapped = days.map((day) => {
      const intensity = Math.max(day.checkins / maxCheckins, day.focusMinutes / maxFocus);
      return { ...day, level: levelOf(intensity) };
    });
    return {
      cells: mapped,
      active: mapped.filter((d) => d.checkins > 0 || d.focusMinutes > 0),
    };
  }, [days]);

  const first = days[0];
  const firstDow = first ? new Date(`${first.date}T00:00:00`).getDay() : 0;

  function onKeyDown(event: React.KeyboardEvent) {
    const step =
      event.key === 'ArrowRight'
        ? 1
        : event.key === 'ArrowLeft'
          ? -1
          : event.key === 'ArrowDown'
            ? 7
            : event.key === 'ArrowUp'
              ? -7
              : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = Math.min(cells.length - 1, Math.max(0, focusIndex + step));
    setFocusIndex(next);
    cellRefs.current[next]?.focus();
  }

  if (listView) {
    return (
      <div className="heatmap">
        <div className="heatmap-toolbar">
          <button className="btn btn-ghost btn-small" onClick={() => setListView(false)}>
            格子视图
          </button>
        </div>
        {active.length === 0 ? (
          <p className="muted">这个月还没有记录。</p>
        ) : (
          <table className="data-table heatmap-table">
            <caption className="sr-only">{monthLabel} 的打卡与专注记录</caption>
            <thead>
              <tr>
                <th scope="col">日期</th>
                <th scope="col">打卡</th>
                <th scope="col">专注</th>
              </tr>
            </thead>
            <tbody>
              {active.map((day) => (
                <tr key={day.date}>
                  <td className="num">{day.date.slice(5)}</td>
                  <td className="num">{day.checkins} 次</td>
                  <td className="num">{day.focusMinutes} 分钟</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  return (
    <div className="heatmap">
      <div className="heatmap-toolbar">
        <button className="btn btn-ghost btn-small" onClick={() => setListView(true)}>
          列表视图
        </button>
      </div>

      <div className="heatmap-weekdays" aria-hidden="true">
        {weekdayNames().map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div
        className="heatmap-grid"
        role="grid"
        aria-label={`${monthLabel} 打卡与专注热力图，共 ${active.length} 天有记录`}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: firstDow }).map((_, i) => (
          <span key={`empty-${i}`} className="heatmap-cell empty" aria-hidden="true" />
        ))}
        {cells.map((day, index) => (
          <span
            key={day.date}
            ref={(el) => {
              cellRefs.current[index] = el;
            }}
            className={`heatmap-cell level-${day.level}${
              today && day.date === today ? ' is-today' : ''
            }`}
            role="gridcell"
            tabIndex={index === focusIndex ? 0 : -1}
            aria-label={`${heatLabel(day)}${today && day.date === today ? '，今天' : ''}`}
            title={heatLabel(day)}
            onFocus={() => setFocusIndex(index)}
          />
        ))}
      </div>

      <div className="heatmap-legend">
        <span>{monthLabel}</span>
        <div className="heatmap-scale" aria-hidden="true">
          <span>无</span>
          <span className="heatmap-cell level-0" />
          <span>少</span>
          <span className="heatmap-cell level-1" />
          <span className="heatmap-cell level-2" />
          <span className="heatmap-cell level-3" />
          <span className="heatmap-cell level-4" />
          <span>多</span>
        </div>
      </div>

      <p className="field-hint">
        共 <span className="num">{active.length}</span> 天有记录；颜色越深表示当天打卡与专注越多。
        用方向键可逐格查看，或切到列表视图逐条读。
      </p>
    </div>
  );
}
