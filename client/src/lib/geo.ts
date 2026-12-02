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

/** 秒/公里 → 5'30"。不可信的值统一显示 --'--"（P1-04：以前会四舍五入成 0'00"） */
export function formatPace(secondsPerKm: number | null | undefined): string {
  if (!secondsPerKm || !Number.isFinite(secondsPerKm)) return "--'--\"";
  /* 30s/km 以下或 30min/km 以上都不是人能跑出来的配速，按无效处理 */
  if (secondsPerKm < 30 || secondsPerKm > 1800) return "--'--\"";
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

/**
 * 配速分档与着色。
 *
 * 方案 §4.3.3：三档必须「色相 + 明度 + 线型 + 线宽」四重编码。
 * 原因是实测三档的灰度相对亮度几乎相等（0.111 / 0.125 / 0.145），
 * 而且红绿在红绿色盲下会趋同——只靠颜色无法分辨。
 *
 * 颜色一律返回 CSS 变量引用，这样深色模式自动生效
 * （原来这里是硬编码 hex，深色下不会变）。
 */
export type PaceTier = 'fast' | 'steady' | 'slow' | 'unknown';

const PACE_COLOR_VAR: Record<PaceTier, string> = {
  fast: 'var(--pace-fast)',
  steady: 'var(--pace-steady)',
  slow: 'var(--pace-slow)',
  unknown: 'var(--pace-none)',
};

export function paceTier(pace: number | null | undefined, reference: number | null): PaceTier {
  if (!pace || pace <= 0) return 'unknown';
  if (!reference || reference <= 0) return 'steady';
  if (pace <= reference * 0.95) return 'fast';
  if (pace >= reference * 1.08) return 'slow';
  return 'steady';
}

export function paceColor(pace: number | null, reference: number | null): string {
  return PACE_COLOR_VAR[paceTier(pace, reference)];
}

/** 按档位取色（RouteMap 合成 path 时用） */
export function paceColorForTier(tier: PaceTier): string {
  return PACE_COLOR_VAR[tier];
}

/** 线型：慢档与无数据用虚线（第二重编码） */
export function paceDash(tier: PaceTier): string | undefined {
  if (tier === 'slow') return 'var(--pace-slow-dash)';
  if (tier === 'unknown') return '4 6';
  return undefined;
}

/** 线宽：快档更粗（第三重编码） */
export function paceWidth(tier: PaceTier): number {
  if (tier === 'fast') return 3;
  if (tier === 'slow') return 2.5;
  return 2;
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
