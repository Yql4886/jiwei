interface BarChartProps {
  data: { label: string; value: number; title?: string }[];
}

/**
 * 柱状图。
 * - 0 值画一条基线而不是最小柱：给 0 也画 4% 的柱，视觉上像"有数据"
 * - 每根柱有 aria-label（原来信息只在 title 里，触屏没有 hover、读屏也读不到）
 */
export default function BarChart({ data }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bar-chart" role="list">
      {data.map((d) => {
        const text = d.title ?? `${d.label}：${d.value} 分钟`;
        /* 标签形如「10/5」：竖排成两行，避免 8 根柱时全被截成「10/…」（P2-03） */
        const parts = d.label.split('/');
        return (
          <div
            className={`bar-col${d.value > 0 ? '' : ' zero'}`}
            key={d.label}
            role="listitem"
            aria-label={text}
            title={text}
          >
            <div className="bar-track">
              {d.value > 0 ? (
                <div className="bar-fill" style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }} />
              ) : (
                <div className="bar-zero" aria-hidden="true" />
              )}
            </div>
            <span className="bar-label num">
              {parts.map((part, index) => (
                <span key={index}>{part}</span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
