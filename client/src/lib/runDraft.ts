/**
 * 跑步保存失败时的本地暂存。
 *
 * 背景：跑步数据量最大（轨迹最多 4000 点），但此前是唯一没有任何本地持久化的模块
 * —— 断网时点保存会直接丢掉整条轨迹，且没有重试入口（方案 TC-RISK-004/005）。
 * 这里把「待上传的完整请求体」先落到 localStorage，保存成功后清除。
 */
const DRAFT_KEY = 'jiwei.run.draft';

export interface RunDraftPayload {
  kind: 'outdoor';
  planId: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  calories: number;
  habitId: number | null;
  checkinDate?: string;
  points: unknown[];
  splits: unknown[];
}

export interface RunDraft {
  payload: RunDraftPayload;
  /** 首次暂存时间（ISO） */
  savedAt: string;
  /** 已尝试保存次数 */
  attempts: number;
  lastError?: string;
}

export function readRunDraft(): RunDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunDraft;
    if (!parsed?.payload?.startedAt) return null;
    return parsed;
  } catch {
    // 损坏的草稿不应阻塞页面
    return null;
  }
}

export function writeRunDraft(payload: RunDraftPayload, lastError?: string): RunDraft {
  const previous = readRunDraft();
  const draft: RunDraft = {
    payload,
    savedAt: previous?.savedAt ?? new Date().toISOString(),
    attempts: (previous?.attempts ?? 0) + 1,
    lastError,
  };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // 隐私模式或配额满：暂存失败也不能让页面崩，只是这次救不回来
  }
  return draft;
}

export function clearRunDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // 忽略
  }
}

/** 把 ISO 时间显示成「10-05 07:30」这类短格式 */
export function formatDraftTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
