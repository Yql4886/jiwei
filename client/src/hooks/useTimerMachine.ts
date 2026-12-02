import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from '../api';
import { useHabits } from './useHabits';
import { useToast } from './useToast';
import {
  getTimerState,
  hydrateTimerState,
  idleRemainingSec,
  markRecordAttempted,
  markRecordSaved,
  phaseSeconds,
  reconcile,
  remainingSec,
  retryableRecords,
  subscribeTimer,
  type CompletionEvent,
  type CompletedFocusRecord,
  type Phase,
  type TimerSession,
  type TimerState,
} from '../lib/timerMachine';
import {
  armAlertForBackground,
  checkExactAlarmPermission,
  clearDeliveredAlert,
  ensureFocusChannel,
  requestAlertPermission,
  syncSessionAlert,
  type ExactAlarmStatus,
} from '../lib/timerAlerts';
import { isAudioReady, playChime, vibrate } from '../lib/sound';
import { isNative } from '../lib/native';
import { refreshTimerClock } from '../lib/timerClock';

/* ---------------- 页面用：状态 + 每秒重绘 ---------------- */

export interface TimerView {
  state: TimerState;
  phase: Phase;
  plannedSec: number;
  remainingSec: number;
  progress: number;
  running: boolean;
  paused: boolean;
  session: TimerSession | null;
}

export function useTimerMachine(): TimerView {
  hydrateTimerState();
  const state = useSyncExternalStore(subscribeTimer, getTimerState, getTimerState);
  const [, forceTick] = useState(0);

  /* tick 只负责重绘：它不推进任何状态，完成判定在 reconcile 里 */
  useEffect(() => {
    const id = window.setInterval(() => forceTick((value) => (value + 1) % 1_000_000), 250);
    return () => window.clearInterval(id);
  }, []);

  const session = state.session;
  const phase = session?.phase ?? state.idle.phase;
  const plannedSec = session?.plannedSec ?? phaseSeconds(state.durations, phase);
  const left = session ? remainingSec(session) : idleRemainingSec(state);
  const progress = plannedSec > 0 ? Math.min(1, Math.max(0, 1 - left / plannedSec)) : 0;

  return {
    state,
    phase,
    plannedSec,
    remainingSec: left,
    progress,
    running: session?.status === 'running',
    paused: session?.status === 'paused',
    session,
  };
}

/* ---------------- 全局：对账 + 提醒 + 上报 ---------------- */

function isForeground(): boolean {
  return typeof document === 'undefined' || document.visibilityState === 'visible';
}

/**
 * 「用户真的在看这个页面」——比 visibilityState 严格。
 *
 * 真机实测：锁屏/息屏时 WebView 仍然报 visibilityState === 'visible'，
 * 于是完成流程以为在前台，把刚弹出的系统通知顺手清掉了：
 * 用户只听到一声，拉下通知栏什么都没有。
 * document.hasFocus() 在息屏时为 false，正好能区分这两种情况。
 */
function isTrulyVisible(): boolean {
  if (typeof document === 'undefined') return true;
  if (document.visibilityState !== 'visible') return false;
  return typeof document.hasFocus === 'function' ? document.hasFocus() : true;
}

/**
 * 挂在 Shell 上的全局观察者。
 *
 * 它保证「计时完成」与「当前在哪个页面」无关：
 * - 冷启动即对账；
 * - 页面切回前台、App 从后台恢复即对账；
 * - 每秒一次对账（只是及时发现，不推进状态）；
 * - store 变化时同步系统通知（暂停取消 / 恢复重排 / 完成清掉）。
 */
export function useFocusWatcher(): { exactAlarm: ExactAlarmStatus | null } {
  const { habits } = useHabits();
  const { showToast } = useToast();
  const [exactAlarm, setExactAlarm] = useState<ExactAlarmStatus | null>(null);

  /* effect 里只跑一次，用 ref 拿到最新的习惯与 toast，不因为列表刷新重装监听 */
  const habitsRef = useRef(habits);
  habitsRef.current = habits;
  const toastRef = useRef(showToast);
  toastRef.current = showToast;
  const postingRef = useRef<Set<string>>(new Set());
  const retryingRef = useRef(false);

  const postRecord = useRef(async (record: CompletedFocusRecord): Promise<boolean> => {
    if (postingRef.current.has(record.sessionId)) return false;
    postingRef.current.add(record.sessionId);
    try {
      await api.post('/focus-sessions', {
        plannedMinutes: record.plannedMinutes,
        startedAt: record.startedAt,
        endedAt: record.endedAt,
        habitId: record.habitId,
        completed: true,
        checkinDate: record.checkinDate,
      });
      return true;
    } catch {
      return false;
    } finally {
      postingRef.current.delete(record.sessionId);
    }
  });

  const onCompleted = useRef(async (events: CompletionEvent[]) => {
    for (const event of events) {
      const { session, record, ageMs } = event;
      const fresh = ageMs < 8000;
      const foreground = isForeground();

      // 到点时系统通知已经弹出来了：此时**不要** cancel —— 插件的 cancel 会把
      // 刚弹出来的那条一起清掉（真机复现：19:44:20.608 弹出，20.673 被自己的完成流程 cancel）。
      // 只有"确实在前台看着"时才把通知栏那条清掉，前台已经有应用内提示音了。
      if (isTrulyVisible()) await clearDeliveredAlert(session.notifId);

      if (foreground && fresh && isAudioReady()) {
        playChime();
        vibrate();
      }

      if (session.phase === 'focus') {
        const habit = record.habitId
          ? habitsRef.current.find((item) => item.id === record.habitId)
          : undefined;
        toastRef.current(habit ? `专注完成，已计入「${habit.name}」` : '本轮专注完成', {
          variant: 'success',
        });

        const ok = await postRecord.current(record);
        if (ok) {
          markRecordSaved(record.sessionId);
        } else {
          markRecordAttempted(record.sessionId);
          toastRef.current('专注已完成，但记录没保存上；回到页面会自动重试', {
            variant: 'warning',
          });
        }
      } else {
        toastRef.current('休息结束，可以开始下一轮专注', { variant: 'info' });
      }
    }
  });

  const retryPending = useRef(async () => {
    if (retryingRef.current) return;
    retryingRef.current = true;
    try {
      const pending = retryableRecords();
      for (const record of pending) {
        const ok = await postRecord.current(record);
        if (ok) markRecordSaved(record.sessionId);
        else markRecordAttempted(record.sessionId);
      }
    } finally {
      retryingRef.current = false;
    }
  });

  const runReconcile = useRef((trigger: string) => {
    const result = reconcile(trigger);
    if (result.completed.length > 0) void onCompleted.current(result.completed);
  });

  const globalRun = useRef(() => {
    runReconcile.current('tick');
    void refreshTimerClock();
  });

  useEffect(() => {
    hydrateTimerState();

    // 冷启动先补一次时钟基准，再对账 —— 顺序反了会拿旧基准算剩余时间
    void refreshTimerClock().then(() => {
      runReconcile.current('mount');
      void retryPending.current();
    });

    const id = window.setInterval(() => globalRun.current(), 1000);

    if (isNative()) {
      void checkExactAlarmPermission().then(setExactAlarm);
      void ensureFocusChannel();
    }

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void refreshTimerClock().then(() => runReconcile.current('foreground'));
      void retryPending.current();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    let removeAppState: (() => void) | null = null;
    let disposed = false;
    if (isNative()) {
      void import('@capacitor/app')
        .then(({ App }) =>
          App.addListener('appStateChange', (state) => {
            if (!state.isActive) {
              // 退到后台：确保系统通知还在（部分 ROM 清通知栏后需要重排）
              void armAlertForBackground(getTimerState().session);
              return;
            }
            void refreshTimerClock().then(() => runReconcile.current('resume'));
            void retryPending.current();
          })
        )
        .then((handle) => {
          if (disposed) void handle.remove();
          else removeAppState = () => void handle.remove();
        })
        .catch(() => {
          /* 没有 App 插件时只靠 visibilitychange */
        });
    }

    return () => {
      disposed = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      removeAppState?.();
    };
  }, []);

  /* 系统通知与状态机同源：签名不变就不重排，避免把已排好的闹钟反复推翻 */
  useEffect(() => {
    let previousNotifId: number | null = null;
    let signature = '';
    const sync = () => {
      const session = getTimerState().session;
      const nextSignature = session
        ? `${session.id}:${session.status}:${session.deadlineWallMs ?? 0}`
        : 'none';
      if (nextSignature === signature) return;
      signature = nextSignature;
      void syncSessionAlert(session, previousNotifId);
      previousNotifId = session?.notifId ?? null;
    };
    sync();
    return subscribeTimer(sync);
  }, []);

  return { exactAlarm };
}

/* ---------------- 开始前的准备（权限 / 渠道 / 精确闹钟） ---------------- */

export interface AlertReadiness {
  permission: 'granted' | 'denied' | 'unsupported';
  exactAlarm: ExactAlarmStatus;
}

/**
 * 点击「开始」时调用：必须在用户手势里，通知权限与音频上下文都要趁这个时候要。
 *
 * 加了 3.5 秒超时兜底：原生调用（权限弹窗、渠道创建）任何一步卡住，
 * 都不能挡住计时本身。宁可这一轮没有系统提醒，也不能点了「开始」没反应
 * （真机上就踩过：插件 Proxy 的 then 永远不 settle，整个开始流程静默失败）。
 */
export async function prepareFocusAlerts(): Promise<AlertReadiness> {
  // 超时兜底用 unsupported：这时权限弹窗可能还开着、用户还没选，
  // 判成 denied 会立刻弹一条"权限未开启"的错误提示
  const fallback: AlertReadiness = {
    permission: 'unsupported',
    exactAlarm: { granted: false, unknown: true },
  };
  if (!isNative()) {
    return { permission: 'unsupported', exactAlarm: { granted: true, unknown: true } };
  }

  const work = (async (): Promise<AlertReadiness> => {
    const permission = await requestAlertPermission();
    await ensureFocusChannel();
    const exactAlarm = await checkExactAlarmPermission();
    return { permission, exactAlarm };
  })();

  const timeout = new Promise<AlertReadiness>((resolve) => {
    setTimeout(() => resolve(fallback), 8000);
  });

  try {
    return await Promise.race([work, timeout]);
  } catch {
    return fallback;
  }
}
