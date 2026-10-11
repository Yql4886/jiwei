import { useMemo } from 'react';
import type { GeoPoint } from '../types';
import { haversineMeters, paceColor } from '../lib/geo';

interface RouteMapProps {
  points: GeoPoint[];
  height?: number;
  colorByPace?: boolean;
  referencePace?: number | null;
}

const VIEW_WIDTH = 300;
const MAX_COLORED_SEGMENTS = 1200;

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

    const segments: { key: number; x1: number; y1: number; x2: number; y2: number; color: string }[] = [];
    const withPace = colorByPace && points.length <= MAX_COLORED_SEGMENTS;

    if (withPace) {
      for (let i = 1; i < points.length; i++) {
        const from = at(i - 1);
        const to = at(i);
        const seconds = (new Date(points[i].t).getTime() - new Date(points[i - 1].t).getTime()) / 1000;
        const meters = haversineMeters(points[i - 1], points[i]);
        const pace = seconds > 0 && meters > 1 ? seconds / (meters / 1000) : null;
        segments.push({
          key: i,
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          color: paceColor(pace, referencePace),
        });
      }
    }

    const polyline = projected
      .map((_, index) => {
        const p = at(index);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

    return { segments, polyline, start: at(0), end: at(points.length - 1) };
  }, [points, height, colorByPace, referencePace]);

  if (!view) {
    return (
      <div className="route-map route-map-empty" style={{ height }}>
        <span>{points.length === 0 ? '等待定位…' : '轨迹点还太少'}</span>
      </div>
    );
  }

  return (
    <div className="route-map">
      <svg viewBox={`0 0 ${VIEW_WIDTH} ${height}`} role="img" aria-label="跑步轨迹">
        <rect x="0" y="0" width={VIEW_WIDTH} height={height} rx="10" className="route-map-bg" />
        {view.segments.length > 0 ? (
          view.segments.map((segment) => (
            <line
              key={segment.key}
              x1={segment.x1}
              y1={segment.y1}
              x2={segment.x2}
              y2={segment.y2}
              stroke={segment.color}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          ))
        ) : (
          <polyline
            points={view.polyline}
            fill="none"
            stroke="#4c9bd6"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <circle cx={view.start.x} cy={view.start.y} r={4.5} fill="#2f9e6f" stroke="#ffffff" strokeWidth={1.6} />
        <circle cx={view.end.x} cy={view.end.y} r={4.5} fill="#d9853a" stroke="#ffffff" strokeWidth={1.6} />
      </svg>
    </div>
  );
}
