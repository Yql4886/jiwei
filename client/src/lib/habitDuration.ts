export function extractDurationMinutes(name: string): number | null {
  const match = name.match(/(\d+)\s*分钟/);
  if (!match) return null;
  return Math.min(240, Math.max(1, Number(match[1])));
}

export function hasDurationLabel(name: string): boolean {
  return /\d+\s*分钟/.test(name);
}

export function replaceDurationMinutes(name: string, minutes: number | null): string {
  if (minutes === null) {
    return name.replace(/\s*\d+\s*分钟/g, '').trim();
  }
  const label = `${minutes}分钟`;
  if (hasDurationLabel(name)) {
    return name.replace(/(\d+)\s*分钟/, label);
  }
  return name.trim() ? `${name.trim()} ${label}` : name;
}
