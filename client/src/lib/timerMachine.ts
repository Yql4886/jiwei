import { localDateString } from './date';
import { monotonicNow } from './timerClock';

/**
 * 专注计时的状态机。
 *
 * 核心原则（对应《积微 App 优化方向建议》4.1）：
 * **「完成」不是定时器回调里执行的一个动作，而是可以由时间推算出来的一个状态。**
 *
 * - 每个阶段是一条 Session 记录，带墙钟截止时刻与单调时钟截止时刻；
 * - `remainingSec()` 只是 `deadline - now` 的纯函数，任何时刻都能重算；
 * - `reconcile()` 在任何时机被调用都可以，负责把「现在的时间」和「库里的会话」对齐；
 * - tick 只负责重绘，绝不推进状态；
 * - 完成是幂等的：先把 session 就地落成完成态（同步写盘），再产出一次事件。
 *
 * 存储用 localStorage（同步写，读改写之间不会被打断），
 * 也就是 Android 上的 WebView Preferences —— 真机上等价于「落 Preferences」。
 */

export type Phase = 'focus' | 'shortBreak' | 'longBreak';

export type SessionStatus = 'running' | 'paused' | 'completed' | 'cancelled';

export interface Durations {
  /** 三个阶段的计划时长（秒），各自独立保存（D-12） */
  focus: number;
  shortBreak: number;
  longBreak: number;
}

export interface TimerSession {
  id: string;
  /** 关联习惯；null = 自由专注 */
  habitId: number | null;
  phase: Phase;
  plannedSec: number;
  /** 开始时刻（墙钟 ISO，仅用于展示与写记录） */
  startedAt: string;
  status: SessionStatus;
  /** 墙钟截止时刻（毫秒） */
  deadlineWallMs: number | null;
  /** 单调时钟截止时刻（毫秒）；无单调时钟环境为 null */
  deadlineMonoMs: number | null;
  /** 暂停时剩下的秒数 */
  pausedRemainingSec: number | null;
  completedAt: string | null;
  /** 系统通知 id（由 session.id 派生，暂停/完成时用同一个 id 取消） */
  notifId: number;
}

export interface CompletedFocusRecord {
  /** 幂等键：同一条记录只会上报一次 */
  sessionId: string;
  habitId: number | null;
  plannedMinutes: number;
  startedAt: string;
  endedAt: string;
  checkinDate: string;
  attempts: number;
}

export interface TimerState {
  version: 2;
  durations: Durations;
  roundsBeforeLongBreak: number;
  /** 待开始阶段的 phase、绑定习惯与计划秒数 */
  idle: { phase: Phase; habitId: number | null };
  /** 已完成的专注轮次（决定长/短休息与圆点） */
  round: number;
  /** 进行中 / 暂停中的会话；null = 待开始 */
  session: TimerSession | null;
  /** 尚未成功上报的完成记录（离线、服务端报错时留下来重试） */
  pending: CompletedFocusRecord[];
}

export interface CompletionEvent {
  session: TimerSession;
  record: CompletedFocusRecord;
  /** 完成发生在多久以前（毫秒），用于决定要不要补一次提醒 */
  ageMs: number;
  /** 下一阶段（已写进 idle） */
  nextPhase: Phase;
}

export interface ReconcileResult {
  completed: CompletionEvent[];
  changed: boolean;
}

const STORAGE_KEY = 'jiwei_timer_v2';
const LEGACY_KEY = 'jiwei_timer_v1';
const MAX_PENDING = 20;

export const DEFAULT_DURATIONS: Durations = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export const PHASE_LABEL: Record<Phase, string> = {
  focus: '专注',
  shortBreak: '短休息',
  longBreak: '长休息',
};

export function phaseLabel(phase: Phase): string {
  return PHASE_LABEL[phase];
}

export function phaseSeconds(durations: Durations, phase: Phase): number {
  return durations[phase];
}

/* ---------------- 状态容器（外部 store，供 useSyncExternalStore 订阅） ---------------- */

type Listener = () => void;

const listeners = new Set<Listener>();
let state: TimerState = createInitialState();
let hydrated = false;

function createInitialState(): TimerState {
  return {
    version: 2,
    durations: { ...DEFAULT_DURATIONS },
    roundsBeforeLongBreak: 4,
    idle: { phase: 'focus', habitId: null },
    round: 0,
    session: null,
    pending: [],
  };
}

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribeTimer(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTimerState(): TimerState {
  return state;
}

function persist(next: TimerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* 存储被禁用（隐私模式）时仍让内存状态可用，只是刷新会丢 */
  }
}

function commit(next: TimerState): void {
  state = next;
  persist(next);
  notify();
}

/* ---------------- 时间推算 ---------------- */

export interface TimePoint {
  wall: number;
  mono: number | null;
}

/** 当前时刻：优先单调时钟，其次墙钟。返回两者供完成判定与展示 */
export function now(): TimePoint {
  return clockOverride ? clockOverride() : { wall: Date.now(), mono: monotonicNow() };
}

/** 仅供验证脚本注入时间；生产路径永远是真实时钟 */
let clockOverride: (() => TimePoint) | null = null;

export function __setClockForTest(next: (() => TimePoint) | null): void {
  clockOverride = next;
}

/**
 * 剩余秒数——纯函数，任何时刻都能重算，不依赖任何事件。
 *
 * 单调截止与墙钟截止同时存在时取**较小值**：
 * - 正常情况两者一致；
 * - 设备重启后单调时钟归零（`deadlineMonoMs` 变成天文数字），取墙钟那个才是对的；
 * - 用户改了系统时间，墙钟那个会跳，单调那个不跳，取较小值仍可能跳一次 ——
 *   所以这里优先用单调值，只有在单调值明显大于计划时长（说明重启过）时才退回墙钟。
 */
export function remainingSec(session: TimerSession | null, at = now()): number {
  if (!session) return 0;
  if (session.status !== 'running') return Math.max(0, session.pausedRemainingSec ?? 0);
  if (session.deadlineMonoMs !== null && at.mono !== null) {
    const monoLeft = (session.deadlineMonoMs - at.mono) / 1000;
    // 单调时钟比计划时长还长 → 设备重启过（elapsedRealtime 归零），单调值不可信
    if (monoLeft <= session.plannedSec + 5) return Math.max(0, monoLeft);
  }
  if (session.deadlineWallMs !== null) {
    return Math.max(0, (session.deadlineWallMs - at.wall) / 1000);
  }
  return Math.max(0, session.pausedRemainingSec ?? 0);
}

/** 待开始阶段的显示秒数 */
export function idleRemainingSec(s = state): number {
  return phaseSeconds(s.durations, s.idle.phase);
}

/* ---------------- 阶段推进 ---------------- */

export function nextPhaseOf(
  phase: Phase,
  round: number,
  roundsBeforeLongBreak: number
): { phase: Phase; round: number } {
  if (phase !== 'focus') return { phase: 'focus', round };
  const nextRound = round + 1;
  const isLong = roundsBeforeLongBreak > 0 && nextRound % roundsBeforeLongBreak === 0;
  return { phase: isLong ? 'longBreak' : 'shortBreak', round: nextRound };
}

/* ---------------- 通知 id ---------------- */

/** session.id → 稳定的正整数通知 id（幂等：同一会话永远同一个 id） */
export function notificationIdFor(sessionId: string): number {
  let hash = 0;
  for (let i = 0; i < sessionId.length; i++) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 2_000_000_000) + 1000;
}

function createSessionId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `focus-${random}`;
}

/* ---------------- 动作 ---------------- */

export function startSession(): ReconcileResult & { session: TimerSession | null } {
  // 开始之前先对账：上一轮完成态还没结算的话，先结算
  const reconciled = reconcile('start');
  const current = state;
  if (current.session) return { ...reconciled, session: current.session };

  const at = now();
  const plannedSec = phaseSeconds(current.durations, current.idle.phase);
  const session: TimerSession = {
    id: createSessionId(),
    habitId: current.idle.habitId,
    phase: current.idle.phase,
    plannedSec,
    startedAt: new Date(at.wall).toISOString(),
    status: 'running',
    deadlineWallMs: at.wall + plannedSec * 1000,
    deadlineMonoMs: at.mono === null ? null : at.mono + plannedSec * 1000,
    pausedRemainingSec: null,
    completedAt: null,
    notifId: 0,
  };
  session.notifId = notificationIdFor(session.id);
  commit({ ...current, session });
  return { ...reconciled, changed: true, session };
}

export function pauseSession(): void {
  const current = state;
  const session = current.session;
  if (!session || session.status !== 'running') return;
  const left = remainingSec(session);
  commit({
    ...current,
    session: {
      ...session,
      status: 'paused',
      pausedRemainingSec: left,
      deadlineWallMs: null,
      deadlineMonoMs: null,
    },
  });
}

export function resumeSession(): ReconcileResult {
  const reconciled = reconcile('resume');
  const current = state;
  const session = current.session;
  if (!session || session.status !== 'paused') return reconciled;
  const at = now();
  const left = Math.max(1, session.pausedRemainingSec ?? 0);
  commit({
    ...current,
    session: {
      ...session,
      status: 'running',
      pausedRemainingSec: null,
      deadlineWallMs: at.wall + left * 1000,
      deadlineMonoMs: at.mono === null ? null : at.mono + left * 1000,
    },
  });
  return { ...reconciled, changed: true };
}

/** 放弃本轮（重置）：不写记录、不打卡 */
export function cancelSession(): void {
  const current = state;
  if (!current.session) return;
  commit({ ...current, session: null });
}

/** 切换待开始阶段（有进行中的会话时不允许，避免"切了标签但计时还在跑"的错位） */
export function selectIdlePhase(phase: Phase): void {
  const current = state;
  if (current.session) return;
  commit({ ...current, idle: { ...current.idle, phase } });
}

export function bindHabit(habitId: number | null): void {
  const current = state;
  commit({
    ...current,
    idle: { ...current.idle, habitId },
    session: current.session ? { ...current.session, habitId } : null,
  });
}

/** 改三个阶段的时长（秒）。进行中的会话不受影响 —— 它有自己的 plannedSec */
export function setDurations(patch: Partial<Durations>): void {
  const current = state;
  const durations: Durations = { ...current.durations };
  for (const key of ['focus', 'shortBreak', 'longBreak'] as const) {
    const value = patch[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      durations[key] = Math.max(60, Math.min(240 * 60, Math.round(value)));
    }
  }
  commit({ ...current, durations });
}

export function setRoundsBeforeLongBreak(value: number): void {
  const current = state;
  const rounds = Math.max(1, Math.min(12, Math.round(value)));
  commit({ ...current, roundsBeforeLongBreak: rounds });
}

export function applyPreset(preset: Partial<Durations> & { roundsBeforeLongBreak?: number }): void {
  const current = state;
  const durations: Durations = {
    focus: preset.focus ?? current.durations.focus,
    shortBreak: preset.shortBreak ?? current.durations.shortBreak,
    longBreak: preset.longBreak ?? current.durations.longBreak,
  };
  commit({
    ...current,
    durations,
    roundsBeforeLongBreak: preset.roundsBeforeLongBreak ?? current.roundsBeforeLongBreak,
  });
}

/* ---------------- 完成记录 ---------------- */

export function markRecordSaved(sessionId: string): void {
  const current = state;
  const pending = current.pending.filter((record) => record.sessionId !== sessionId);
  if (pending.length === current.pending.length) return;
  commit({ ...current, pending });
}

export function markRecordAttempted(sessionId: string): void {
  const current = state;
  const pending = current.pending.map((record) =>
    record.sessionId === sessionId ? { ...record, attempts: record.attempts + 1 } : record
  );
  commit({ ...current, pending });
}

/** 待重试的上报（最多 5 次，避免死循环刷接口） */
export function retryableRecords(s = state): CompletedFocusRecord[] {
  return s.pending.filter((record) => record.attempts < 5);
}

/* ---------------- 对账 ---------------- */

/**
 * 把「现在的时间」和「库里的会话」对齐。四个时机都调它：
 * 冷启动、页面切回前台、App 从后台恢复、每次 tick（tick 只是为了及时发现，不是为了推进）。
 *
 * 幂等：先把 session 就地落成完成态再产出事件，第二次调用看不到 running 会话，不会再产出事件。
 */
export function reconcile(_trigger: string): ReconcileResult {
  const current = state;
  const session = current.session;
  if (!session || session.status !== 'running') return { completed: [], changed: false };

  const at = now();
  const left = remainingSec(session, at);
  if (left > 0) return { completed: [], changed: false };

  const endedWall = session.deadlineWallMs ?? at.wall;
  const endedAt = new Date(endedWall).toISOString();
  const next = nextPhaseOf(session.phase, current.round, current.roundsBeforeLongBreak);

  const record: CompletedFocusRecord | null =
    session.phase === 'focus'
      ? {
          sessionId: session.id,
          habitId: session.habitId,
          plannedMinutes: Math.max(1, Math.round(session.plannedSec / 60)),
          startedAt: session.startedAt,
          endedAt,
          // 打卡日期按**完成那一刻**的本地日期算：跨零点时算到新的一天才符合直觉
          checkinDate: localDateString(new Date(endedWall)),
          attempts: 0,
        }
      : null;

  const pending = record
    ? [...current.pending, record].slice(-MAX_PENDING)
    : current.pending;

  // 先落盘完成态（同步），再产出事件 —— 这一步是幂等的关键
  commit({
    ...current,
    session: null,
    round: next.round,
    idle: { phase: next.phase, habitId: session.habitId },
    pending,
  });

  return {
    completed: [
      {
        session: { ...session, status: 'completed', completedAt: endedAt },
        record: record ?? {
          sessionId: session.id,
          habitId: session.habitId,
          plannedMinutes: Math.max(1, Math.round(session.plannedSec / 60)),
          startedAt: session.startedAt,
          endedAt,
          checkinDate: localDateString(new Date(endedWall)),
          attempts: 5,
        },
        ageMs: Math.max(0, at.wall - endedWall),
        nextPhase: next.phase,
      },
    ],
    changed: true,
  };
}

/* ---------------- 持久化 ---------------- */

interface LegacyState {
  config?: {
    focusMinutes?: number;
    shortBreakMinutes?: number;
    longBreakMinutes?: number;
    roundsBeforeLongBreak?: number;
  };
  state?: {
    phase?: Phase;
    round?: number;
    remainingSeconds?: number;
    endsAt?: number | null;
    totalSeconds?: number;
    habitId?: number | null;
    startedAt?: string | null;
  };
}

function fromLegacy(raw: string): TimerState | null {
  try {
    const parsed = JSON.parse(raw) as LegacyState;
    if (!parsed?.state) return null;
    const config = parsed.config ?? {};
    const durations: Durations = {
      focus: Math.max(60, Math.round((config.focusMinutes ?? 25) * 60)),
      shortBreak: Math.max(60, Math.round((config.shortBreakMinutes ?? 5) * 60)),
      longBreak: Math.max(60, Math.round((config.longBreakMinutes ?? 15) * 60)),
    };
    const legacy = parsed.state;
    const phase: Phase =
      legacy.phase === 'shortBreak' || legacy.phase === 'longBreak' ? legacy.phase : 'focus';

    /* 旧版把「结束时刻」存在 endsAt 里。迁移时保留它：
       用户升级 App 时如果计时正在跑，不应该被清掉。 */
    let session: TimerSession | null = null;
    if (legacy.endsAt && legacy.startedAt) {
      const plannedSec = Math.max(60, Math.round(legacy.totalSeconds ?? durations[phase]));
      const monoAt = monotonicNow();
      session = {
        id: createSessionId(),
        habitId: legacy.habitId ?? null,
        phase,
        plannedSec,
        startedAt: legacy.startedAt,
        status: 'running',
        deadlineWallMs: legacy.endsAt,
        deadlineMonoMs: monoAt === null ? null : monoAt + (legacy.endsAt - Date.now()),
        pausedRemainingSec: null,
        completedAt: null,
        notifId: 0,
      };
      session.notifId = notificationIdFor(session.id);
    }

    return {
      version: 2,
      durations,
      roundsBeforeLongBreak: Math.max(1, config.roundsBeforeLongBreak ?? 4),
      idle: { phase, habitId: legacy.habitId ?? null },
      round: Math.max(0, legacy.round ?? 0),
      session,
      pending: [],
    };
  } catch {
    return null;
  }
}

/** 冷启动加载：先读 v2，读不到再迁移 v1，最后回落到默认值 */
export function hydrateTimerState(): TimerState {
  if (hydrated) return state;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TimerState;
      if (parsed?.version === 2 && parsed.durations) {
        state = {
          ...createInitialState(),
          ...parsed,
          durations: { ...DEFAULT_DURATIONS, ...parsed.durations },
          pending: Array.isArray(parsed.pending) ? parsed.pending : [],
        };
        return state;
      }
    }
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const migrated = fromLegacy(legacyRaw);
      if (migrated) {
        state = migrated;
        persist(state);
        localStorage.removeItem(LEGACY_KEY);
        return state;
      }
    }
  } catch {
    /* 存储损坏：用默认值继续，不阻塞页面 */
  }
  return state;
}

/* ---------------- 展示辅助 ---------------- */

export function formatSeconds(total: number): string {
  const safe = Math.max(0, Math.floor(total));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 供测试使用：清空内存状态（不影响 localStorage） */
export function __resetTimerStateForTest(next?: Partial<TimerState>): void {
  state = { ...createInitialState(), ...next };
  hydrated = true;
  notify();
}
