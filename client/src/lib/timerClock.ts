import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';

/**
 * 计时专用的「两个时钟」。
 *
 * 为什么不能只用 Date.now()：
 * 用户手动改系统时间、跨时区、NTP 校时都会让 `Date.now()` 跳变，倒计时会突然少几分钟或多出半小时。
 * Android 的 `SystemClock.elapsedRealtime()` 是**自开机起的单调时间**，不受这些影响，
 * 但 Web 层读不到它 —— 所以这里加一个 40 行的原生插件暴露出来。
 *
 * 三个来源，按可信度排序：
 * 1. `JiweiClock.elapsedRealtime()`（原生壳）：单调、抗改时间、跨页面刷新有效（设备未重启）；
 * 2. `performance.now()`：单调、抗改时间，但**每次页面重新加载都会归零**，所以只作为原生基准的
 *    推进器（`base + (performance.now() - fetchedAt)`），不单独充当基准；
 * 3. `Date.now()`：最后的兜底。Web 浏览器里只有它，改系统时间确实会让倒计时跳变，
 *    这是浏览器环境的物理上限，不是实现问题 —— 此时把它标记为「非单调」，由调用方如实提示。
 */

interface JiweiClockPlugin {
  elapsedRealtime(): Promise<{ ms: number }>;
}

const JiweiClock = registerPlugin<JiweiClockPlugin>('JiweiClock');

/** 原生基准值（开机以来的毫秒数）与取到它那一刻的 performance.now() */
let monoBase: number | null = null;
let monoBasePerf: number | null = null;

function perfNow(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : 0;
}

/** 冷启动 / 从后台恢复时刷新原生基准：进程被冻结期间 performance.now() 仍会推进，用它外推即可 */
export async function refreshTimerClock(): Promise<boolean> {
  if (!isNative()) {
    monoBase = null;
    monoBasePerf = null;
    return false;
  }
  try {
    const result = await JiweiClock.elapsedRealtime();
    if (typeof result?.ms === 'number' && Number.isFinite(result.ms)) {
      monoBase = result.ms;
      monoBasePerf = perfNow();
      return true;
    }
  } catch {
    /* 插件未注册（旧包）或被系统拒绝：退回 Date.now() */
  }
  monoBase = null;
  monoBasePerf = null;
  return false;
}

/**
 * 单调时间（毫秒）。无法取得单调基准时返回 null ——
 * 调用方这时才退回 `Date.now()`，并在界面上说明「本机计时抗改时间能力有限」。
 */
export function monotonicNow(): number | null {
  if (monoBase === null || monoBasePerf === null) return null;
  return monoBase + (perfNow() - monoBasePerf);
}

/** 单调时钟是否可用（决定「改系统时间」用例能否通过） */
export function hasMonotonicClock(): boolean {
  return monoBase !== null && monoBasePerf !== null;
}

/** 页面可见性 + 原生前后台恢复时都调用：保证基准不会因为长时间挂起而漂移 */
export function watchTimerClock(onRefresh?: (ok: boolean) => void): () => void {
  let disposed = false;
  const refresh = () => {
    if (disposed) return;
    void refreshTimerClock().then((ok) => onRefresh?.(ok));
  };
  refresh();

  const onVisible = () => {
    if (document.visibilityState === 'visible') refresh();
  };
  document.addEventListener('visibilitychange', onVisible);

  let removeAppState: (() => void) | null = null;
  if (isNative()) {
    void import('@capacitor/app')
      .then(({ App }) =>
        App.addListener('appStateChange', (state) => {
          if (state.isActive) refresh();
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
    document.removeEventListener('visibilitychange', onVisible);
    removeAppState?.();
  };
}
