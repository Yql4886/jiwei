import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../api';

/**
 * 提交类操作的状态机。
 *
 * 为什么必须有它（docs/UI-方案-iOS风格.md §5.1 硬规则 2）：
 *   「任何异步操作都不许停在无法判断的中间态」——
 *   所以每次提交都带**硬时限**，到点强制离开 pending，落到一个终态。
 *
 * 终态：
 *   ok        成功
 *   timeout   到硬时限仍未确认（自己 abort，或 api 层先超时）
 *   offline   断网 / 网络层失败
 *   server    5xx 或其它服务端异常
 *   invalid   4xx：字段级/业务校验失败，message 可直接展示
 *   canceled  用户主动离开触发的取消（不打扰）
 */
export type SubmitState =
  | 'idle'
  | 'pending'
  | 'ok'
  | 'timeout'
  | 'offline'
  | 'server'
  | 'invalid'
  | 'canceled';

export interface SubmitOutcome<T> {
  ok: boolean;
  data?: T;
  state: SubmitState;
  message: string | null;
}

export interface UseSubmitOptions<T> {
  /** 硬时限（毫秒）。普通接口 15000，轨迹上传与交卷 60000 */
  deadlineMs?: number;
  onSuccess?: (data: T) => void;
}

export interface UseSubmitApi<T> {
  state: SubmitState;
  error: string | null;
  /** 已等待毫秒（pending 期间每秒刷新，用于「已等 9 秒」这类文案） */
  elapsedMs: number;
  elapsedSeconds: number;
  isPending: boolean;
  isDone: boolean;
  deadlineSeconds: number;
  run: () => Promise<SubmitOutcome<T>>;
  reset: () => void;
}

const CANCELED: SubmitOutcome<never> = { ok: false, state: 'canceled', message: null };

export function useSubmit<T>(
  request: (signal: AbortSignal) => Promise<T>,
  options: UseSubmitOptions<T> = {}
): UseSubmitApi<T> {
  const { deadlineMs = 15_000 } = options;
  const [state, setState] = useState<SubmitState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const optionsRef = useRef(options);
  const requestRef = useRef(request);
  optionsRef.current = options;
  requestRef.current = request;

  // 卸载时中断在途请求，避免晚到的响应污染状态
  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    []
  );

  const reset = useCallback(() => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setState('idle');
    setError(null);
    setElapsedMs(0);
  }, []);

  const run = useCallback(async (): Promise<SubmitOutcome<T>> => {
    runIdRef.current += 1;
    const myId = runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState('pending');
    setError(null);
    setElapsedMs(0);

    const startedAt = Date.now();
    let timedOut = false;
    const deadlineTimer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, deadlineMs);
    const ticker = window.setInterval(() => {
      if (runIdRef.current === myId) setElapsedMs(Date.now() - startedAt);
    }, 1000);

    const settle = (
      next: SubmitState,
      message: string | null,
      data?: T
    ): SubmitOutcome<T> => {
      // 被更新的一次提交取代：静默，不打扰用户
      if (runIdRef.current !== myId) return { ...CANCELED };
      setState(next);
      setError(message);
      return { ok: next === 'ok', data, state: next, message };
    };

    try {
      const data = await requestRef.current(controller.signal);
      if (runIdRef.current !== myId) return { ...CANCELED };
      setState('ok');
      optionsRef.current.onSuccess?.(data);
      return { ok: true, data, state: 'ok', message: null };
    } catch (e) {
      // 自己 abort 的（硬时限到点）优先于 api 层的 ABORTED 判断
      if (timedOut) {
        return settle('timeout', `已等待 ${Math.round(deadlineMs / 1000)} 秒没有响应`);
      }
      if (e instanceof ApiError) {
        if (e.code === 'ABORTED') return settle('canceled', null);
        if (e.code === 'TIMEOUT') return settle('timeout', e.message);
        if (e.code === 'NETWORK' || e.status === 0) return settle('offline', e.message);
        if (e.status >= 500) return settle('server', '服务器内部错误，请稍后重试');
        if (e.status >= 400) return settle('invalid', e.message);
      }
      return settle('server', e instanceof Error ? e.message : '未知错误');
    } finally {
      window.clearTimeout(deadlineTimer);
      window.clearInterval(ticker);
      if (runIdRef.current === myId) setElapsedMs(Date.now() - startedAt);
    }
  }, [deadlineMs]);

  return {
    state,
    error,
    elapsedMs,
    elapsedSeconds: Math.floor(elapsedMs / 1000),
    isPending: state === 'pending',
    isDone: state === 'ok',
    deadlineSeconds: Math.round(deadlineMs / 1000),
    run,
    reset,
  };
}
