import { useMemo } from 'react';
import type { GeoPoint } from '../types';
import {
  haversineMeters,
  paceColorForTier,
  paceDash,
  paceTier,
  paceWidth,
  type PaceTier,
} from '../lib/geo';

interface RouteMapProps {
  points: GeoPoint[];
  height?: number;
  colorByPace?: boolean;
  referencePace?: number | null;
}

const VIEW_WIDTH = 300;
/* 抽稀后的着色段上限：原来 1200 段会生成 1200 个 <line>，
   且每 2 秒随 setPoints 整体重渲染（方案 §10-11） */
const MAX_COLORED_SEGMENTS = 600;

/** 纯 SVG 轨迹：不用地图底图，按经纬度投影后自适应缩放 */
export default function RouteMap({
  points,
  height = 200,
  colorByPace = true,
  referencePace = null,
}: RouteMapProps) {
  const view = useMemo(() => {
    if (points.length < 2) return null;

    const latRef = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const kx = Math.cos((latRef * Math.PI) / 180);
    const projected = points.map((p) => ({ x: p.lon * kx, y: -p.lat }));

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of projected) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const pad = 10;
    const spanX = Math.max(maxX - minX, 1e-6);
    const spanY = Math.max(maxY - minY, 1e-6);
    const scale = Math.min((VIEW_WIDTH - pad * 2) / spanX, (height - pad * 2) / spanY);
    const offsetX = (VIEW_WIDTH - spanX * scale) / 2 - minX * scale;
    const offsetY = (height - spanY * scale) / 2 - minY * scale;
    const at = (index: number) => ({
      x: projected[index].x * scale + offsetX,
      y: projected[index].y * scale + offsetY,
    });

    /* 按档位把线段合成 3 条 <path>，而不是每段一个 <line>。
       实测抽稀后仍可能有两三百段，合成后 DOM 节点恒为 ≤3 条。 */
    const paths: { tier: PaceTier; d: string }[] = [];
    const withPace = colorByPace && points.length <= MAX_COLORED_SEGMENTS;

    if (withPace) {
      const byTier = new Map<PaceTier, string[]>();
      for (let i = 1; i < points.length; i++) {
        const from = at(i - 1);
        const to = at(i);
        const seconds = (new Date(points[i].t).getTime() - new Date(points[i - 1].t).getTime()) / 1000;
        const meters = haversineMeters(points[i - 1], points[i]);
        const pace = seconds > 0 && meters > 1 ? seconds / (meters / 1000) : null;
        const tier = paceTier(pace, referencePace);
        const segment = `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
        const list = byTier.get(tier);
        if (list) list.push(segment);
        else byTier.set(tier, [segment]);
      }
      for (const [tier, segments] of byTier) {
        paths.push({ tier, d: segments.join('') });
      }
    }

    const polyline = projected
      .map((_, index) => {
        const p = at(index);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

    return { paths, polyline, start: at(0), end: at(points.length - 1) };
  }, [points, height, colorByPace, referencePace]);

  if (!view) {
    return (
      <div className="route-map route-map-empty" style={{ height }}>
        <span>{points.length === 0 ? '还没有轨迹点' : '轨迹点还太少'}</span>
      </div>
    );
  }

  /* 只有 2 个点时不能画成一条实线冒充轨迹：用虚线连接 + 明确告知还差多少 */
  const tooFewPoints = points.length < 3;

  return (
    <div className="route-map">
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
        role="img"
        aria-label={
          tooFewPoints
            ? `轨迹点不足（${points.length} 个），仅显示起终点示意`
            : `跑步轨迹，共 ${points.length} 个点`
        }
      >
        <rect x="0" y="0" width={VIEW_WIDTH} height={height} rx="10" className="route-map-bg" />
        {tooFewPoints ? (
          <line
            x1={view.start.x}
            y1={view.start.y}
            x2={view.end.x}
            y2={view.end.y}
            strokeLinecap="round"
            style={{ stroke: 'var(--pace-none)', strokeWidth: 2, strokeDasharray: '4 6' }}
          />
        ) : view.paths.length > 0 ? (
          /* 用 style 而不是 presentation 属性：CSS 变量在属性里不可靠（深色下不会变）。
             每条 path 承载一个档位的所有线段，DOM 节点数恒为 ≤3。 */
          view.paths.map((path) => (
            <path
              key={path.tier}
              d={path.d}
              fill="none"
              strokeLinecap="round"
              style={{
                stroke: paceColorForTier(path.tier),
                strokeWidth: paceWidth(path.tier),
                strokeDasharray: paceDash(path.tier),
              }}
            />
          ))
        ) : (
          <polyline
            points={view.polyline}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: 'var(--pace-steady)', strokeWidth: 2.4 }}
          />
        )}
        <circle
          cx={view.start.x}
          cy={view.start.y}
          r={4.5}
          strokeWidth={1.6}
          style={{ fill: 'var(--track-start)', stroke: 'var(--surface)' }}
        />
        <circle
          cx={view.end.x}
          cy={view.end.y}
          r={4.5}
          strokeWidth={1.6}
          style={{ fill: 'var(--track-end)', stroke: 'var(--surface)' }}
        />
      </svg>
      {tooFewPoints && (
        <p className="route-map-hint">
          已记录 <span className="num">{points.length}</span> 个点，再走大约 10 米就能画出轨迹
        </p>
      )}
    </div>
  );
}
