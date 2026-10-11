interface BarChartProps {
  data: { label: string; value: number; title?: string }[];
}

export default function BarChart({ data }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bar-chart">
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={d.title ?? `${d.label}: ${d.value} 分钟`}>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
            />
          </div>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

