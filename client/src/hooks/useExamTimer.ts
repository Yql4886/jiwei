import { useCallback, useEffect, useState } from 'react';

/** 把答题进度 / 草稿存到 localStorage，刷新页面不丢 */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      // 损坏的本地进度直接忽略
    }
    return initial;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 隐私模式下写不进去也不影响使用
    }
  }, [key, value]);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(key);
    } catch {
      // 忽略
    }
    setValue(initial);
  }, [key, initial]);

  return [value, setValue, reset] as const;
}

/**
 * 考试计时：**以绝对时间为基准**（Date.now 差值），而不是每秒累加。
 *
 * 原来的 `setInterval(() => elapsed + 1)` 在后台/锁屏被浏览器节流时会少计
 * （实测可少 5–9 分钟），与专注计时（endsAt 基准）机制不一致。
 * 现在每秒只是「重新看一眼现在几点」，被节流也不会丢时间。
 */
export function useExamTimer(durationMinutes: number) {
  const [startedAt] = useState(() => Date.now());
  const [pausedMs, setPausedMs] = useState(0);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    // 回到前台立刻校准，不必等下一个 tick
    const onForeground = () => setNowMs(Date.now());
    document.addEventListener('visibilitychange', onForeground);
    window.addEventListener('focus', onForeground);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onForeground);
      window.removeEventListener('focus', onForeground);
    };
  }, []);

  const running = pausedAt === null;
  const currentMs = pausedAt ?? nowMs;
  const elapsed = Math.max(0, Math.floor((currentMs - startedAt - pausedMs) / 1000));
  const totalSeconds = durationMinutes * 60;
  const remaining = Math.max(0, totalSeconds - elapsed);

  const pause = useCallback(() => {
    if (pausedAt !== null) return;
    const at = Date.now();
    setPausedAt(at);
    setNowMs(at);
  }, [pausedAt]);

  const resume = useCallback(() => {
    if (pausedAt === null) return;
    const at = Date.now();
    setPausedMs((acc) => acc + (at - pausedAt));
    setPausedAt(null);
    setNowMs(at);
  }, [pausedAt]);

  return {
    elapsed,
    remaining,
    totalSeconds,
    overtime: elapsed > totalSeconds,
    running,
    pause,
    resume,
  };
}

/** 口语准备/陈述用的倒计时 */
export function useCountdown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (remaining === 0) setRunning(false);
  }, [remaining]);

  return {
    remaining,
    running,
    start: useCallback(() => {
      setRemaining(seconds);
      setRunning(true);
    }, [seconds]),
    stop: useCallback(() => setRunning(false), []),
    reset: useCallback(() => {
      setRemaining(seconds);
      setRunning(false);
    }, [seconds]),
  };
}
