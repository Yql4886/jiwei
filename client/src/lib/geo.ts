import type { GeoPoint } from '../types';

const EARTH_RADIUS = 6371008.8;
const METERS_PER_DEG_LAT = 111320;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 两点球面距离（米） */
export function haversineMeters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function pathDistanceMeters(points: { lat: number; lon: number }[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += haversineMeters(points[i - 1], points[i]);
  return total;
}

/**
 * 道格拉斯-普克抽稀：把轨迹压到「偏差不超过 toleranceMeters」的规模再上传。
 * 投影到起点处的本地平面（等距圆柱），够用且不用引入地图库。
 */
export function simplifyPath<T extends { lat: number; lon: number }>(
  points: T[],
  toleranceMeters = 8
): T[] {
  if (points.length <= 2) return points;
  const latRef = points[0].lat;
  const kx = METERS_PER_DEG_LAT * Math.cos(toRad(latRef));
  const xy = points.map((p) => ({ x: p.lon * kx, y: p.lat * METERS_PER_DEG_LAT }));

  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const toleranceSq = toleranceMeters * toleranceMeters;
  const stack: [number, number][] = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [first, last] = stack.pop()!;
    if (last - first < 2) continue;
    const a = xy[first];
    const b = xy[last];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    let maxDistSq = -1;
    let index = -1;

    for (let i = first + 1; i < last; i++) {
      const p = xy[i];
      let distSq: number;
      if (lengthSq === 0) {
        distSq = (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
      } else {
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq));
        distSq = (p.x - (a.x + t * dx)) ** 2 + (p.y - (a.y + t * dy)) ** 2;
      }
      if (distSq > maxDistSq) {
        maxDistSq = distSq;
        index = i;
      }
    }

    if (maxDistSq > toleranceSq && index > 0) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }

  return points.filter((_, i) => keep[i] === 1);
}

/** 秒/公里 → 5'30" */
export function formatPace(secondsPerKm: number | null | undefined): string {
  if (!secondsPerKm || !Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return "--'--\"";
  const total = Math.round(secondsPerKm);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}'${String(s).padStart(2, '0')}"`;
}

/** 公里数，默认两位小数 */
export function formatKm(meters: number, digits = 2): string {
  return (meters / 1000).toFixed(digits);
}

/** 时长：不足 1 小时用 mm:ss，否则 h:mm:ss */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** 时长（中文，用于列表） */
export function formatRunDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `${h} 小时 ${m} 分`;
  if (m > 0) return `${m} 分 ${total % 60} 秒`;
  return `${total} 秒`;
}

const PACE_COLORS = {
  fast: '#2f9e6f',
  steady: '#4c9bd6',
  slow: '#d9853a',
  unknown: '#8a93a0',
} as const;

/** 相对平均配速上色：快 = 绿，接近平均 = 蓝，慢 = 橙 */
export function paceColor(pace: number | null, reference: number | null): string {
  if (!pace || pace <= 0) return PACE_COLORS.unknown;
  if (!reference || reference <= 0) return PACE_COLORS.steady;
  if (pace <= reference * 0.95) return PACE_COLORS.fast;
  if (pace >= reference * 1.08) return PACE_COLORS.slow;
  return PACE_COLORS.steady;
}

/** 按距离粗估消耗（千卡）：约 60 kcal/公里，仅作参考 */
export function estimateCalories(distanceMeters: number): number {
  return Math.round((distanceMeters / 1000) * 60);
}

export function isValidPoint(point: GeoPoint): boolean {
  return (
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lon) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lon) <= 180
  );
}
