import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoPoint, RunSplit } from '../types';
import { estimateCalories, haversineMeters, isValidPoint, simplifyPath } from '../lib/geo';
import { findPlan, planTotalSeconds, type RunPlan, type RunStage } from '../lib/runPlans';
import { beep, vibrate } from '../lib/sound';
import {
  classifyPermission,
  initialPermissionKind,
  type PermissionKind,
} from '../lib/permission';

export type RunStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface RunResult {
  planId: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  calories: number;
  points: GeoPoint[];
  splits: RunSplit[];
}

export interface GpsState {
  supported: boolean;
  ready: boolean;
  accuracy: number | null;
  /** 给终端用户的一行说明（保留：旧 UI 仍在读它） */
  error: string | null;
  /** 归类后的原因，用于渲染三分支处置指引（方案 §4.5） */
  kind: PermissionKind | null;
}

const MAX_POINTS = 20000;
const MAX_UPLOAD_POINTS = 3000;
const ACCURACY_LIMIT = 60; // 米：超过这个精度就不计入轨迹与距离
const MAX_SPEED = 12; // m/s（约 43 km/h）：超过视为定位漂移
const MIN_STEP = 1.5; // 米：静止抖动过滤
const SPLIT_METERS = 1000;
const PACE_WINDOW_SECONDS = 30;
const POINTS_PUSH_INTERVAL_MS = 2000;

function paceFromWindow(samples: { d: number; e: number }[]): number | null {
  if (samples.length < 2) return null;
  const first = samples[0];
  const last = samples[samples.length - 1];
  const meters = samples.slice(1).reduce((sum, s) => sum + s.d, 0);
  const seconds = last.e - first.e;
  if (meters < 5 || seconds <= 0) return null;
  return seconds / (meters / 1000);
}

/**
 * 户外跑记录器：GPS 取点 → 过滤漂移 → 累计距离/配速 → 每公里分段 → 训练课程阶段推进。
 * 无定位权限时依然记录时长（距离为 0）。
 */
export function useRunTracker(initialPlanId = 'free') {
  const [planId, setPlanId] = useState(initialPlanId);
  const [status, setStatus] = useState<RunStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistance] = useState(0);
  const [currentPace, setCurrentPace] = useState<number | null>(null);
  const [points, setPoints] = useState<GeoPoint[]>([]);
  const [splits, setSplits] = useState<RunSplit[]>([]);
  const [splitProgress, setSplitProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [stageElapsedSeconds, setStageElapsedSeconds] = useState(0);
  const [finished, setFinished] = useState<RunResult | null>(null);
  const [gps, setGps] = useState<GpsState>(() => ({
    supported: typeof navigator !== 'undefined' && 'geolocation' in navigator,
    ready: false,
    accuracy: null,
    error: null,
    kind: null,
  }));

  const plan = useMemo(() => findPlan(planId), [planId]);

  const statusRef = useRef<RunStatus>('idle');
  const startedMsRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const pausedTotalMsRef = useRef(0);
  const pauseStartedMsRef = useRef<number | null>(null);
  const distanceRef = useRef(0);
  const pointsRef = useRef<GeoPoint[]>([]);
  const splitsRef = useRef<RunSplit[]>([]);
  const lastPointRef = useRef<GeoPoint | null>(null);
  const splitDistanceRef = useRef(0);
  const splitStartElapsedRef = useRef(0);
  const paceWindowRef = useRef<{ d: number; e: number }[]>([]);
  const watchIdRef = useRef<number | null>(null);
  const stageIndexRef = useRef(0);
  const stageStartElapsedRef = useRef(0);
  const lastPushRef = useRef(0);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const planRef = useRef<RunPlan>(plan);

  useEffect(() => {
    planRef.current = plan;
  }, [plan]);

  // 还没开跑时，跟着 URL 上的课程切换预览
  useEffect(() => {
    if (statusRef.current === 'idle') setPlanId(initialPlanId);
  }, [initialPlanId]);

  /** 运动时长（秒），暂停期间不增长 */
  const movingElapsed = useCallback((): number => {
    const startedMs = startedMsRef.current;
    if (startedMs === null) return 0;
    const now = pauseStartedMsRef.current ?? Date.now();
    return Math.max(0, (now - startedMs - pausedTotalMsRef.current) / 1000);
  }, []);

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) void lock.release().catch(() => undefined);
  }, []);

  const requestWakeLock = useCallback(async () => {
    type WakeLockNavigator = Navigator & {
      wakeLock?: { request(type: 'screen'): Promise<{ release: () => Promise<void> }> };
    };
    try {
      const nav = navigator as WakeLockNavigator;
      wakeLockRef.current = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      wakeLockRef.current = null; // 不支持或被拒绝时忽略，不影响记录
    }
  }, []);

  const registerPoint = useCallback(
    (point: GeoPoint) => {
      if (statusRef.current !== 'running') return;
      setGps((prev) => ({ ...prev, ready: true, accuracy: point.accuracy ?? null, kind: null }));
      if (point.accuracy !== null && point.accuracy !== undefined && point.accuracy > ACCURACY_LIMIT) {
        return;
      }

      const last = lastPointRef.current;
      if (!last) {
        lastPointRef.current = point;
        pointsRef.current = [point];
        setPoints([point]);
        return;
      }

      const distance = haversineMeters(last, point);
      const seconds = (new Date(point.t).getTime() - new Date(last.t).getTime()) / 1000;
      if (seconds > 0 && distance / seconds > MAX_SPEED) return; // 漂移点丢弃
      if (distance < MIN_STEP) return; // 静止抖动

      distanceRef.current += distance;
      splitDistanceRef.current += distance;
      lastPointRef.current = point;
      if (pointsRef.current.length < MAX_POINTS) pointsRef.current.push(point);

      const window = paceWindowRef.current;
      const elapsed = movingElapsed();
      window.push({ d: distance, e: elapsed });
      const cutoff = elapsed - PACE_WINDOW_SECONDS;
      while (window.length > 1 && window[0].e < cutoff) window.shift();
      setCurrentPace(paceFromWindow(window));

      if (splitDistanceRef.current >= SPLIT_METERS) {
        const duration = Math.max(1, Math.round(elapsed - splitStartElapsedRef.current));
        splitsRef.current = [
          ...splitsRef.current,
          { seq: splitsRef.current.length + 1, distanceMeters: SPLIT_METERS, durationSeconds: duration },
        ];
        setSplits(splitsRef.current.slice());
        splitDistanceRef.current -= SPLIT_METERS;
        splitStartElapsedRef.current = elapsed;
        beep();
        vibrate();
      }

      setDistance(distanceRef.current);
      setSplitProgress(Math.min(1, splitDistanceRef.current / SPLIT_METERS));

      const now = Date.now();
      if (now - lastPushRef.current > POINTS_PUSH_INTERVAL_MS) {
        lastPushRef.current = now;
        setPoints(pointsRef.current.slice());
      }
    },
    [movingElapsed]
  );

  const onPosition = useCallback(
    (position: GeolocationPosition) => {
      const point: GeoPoint = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        t: new Date(position.timestamp || Date.now()).toISOString(),
        altitude: position.coords.altitude,
        accuracy: position.coords.accuracy,
      };
      if (!isValidPoint(point)) return;
      registerPoint(point);
    },
    [registerPoint]
  );

  const onPositionError = useCallback((error: GeolocationPositionError) => {
    /* 判定顺序：非安全上下文 → 设备不支持 → 用户拒绝 → 暂时性错误。
       旧实现把非 HTTPS 误报成「权限被拒绝」，把环境限制说成用户误操作（TC-RISK-010/034）。 */
    const kind = classifyPermission({
      supported: true,
      denied: error.code === error.PERMISSION_DENIED,
    });
    const message =
      kind === 'insecure'
        ? '当前地址不是 HTTPS，浏览器直接禁用了定位'
        : kind === 'denied'
          ? '定位权限被拒绝：本次只记录时长与阶段'
          : error.code === error.POSITION_UNAVAILABLE
            ? '暂时获取不到位置，正在重试'
            : '定位超时，正在重试';
    setGps((prev) => ({ ...prev, kind, error: message }));
  }, []);

  const startWatch = useCallback(() => {
    if (!('geolocation' in navigator)) return;
    watchIdRef.current = navigator.geolocation.watchPosition(onPosition, onPositionError, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 20000,
    });
  }, [onPosition, onPositionError]);

  // 计时 + 训练阶段推进
  useEffect(() => {
    if (status !== 'running' && status !== 'paused') return;
    const tick = () => {
      const elapsed = movingElapsed();
      setElapsedSeconds(elapsed);
      const currentPlan = planRef.current;
      if (statusRef.current !== 'running' || currentPlan.stages.length === 0) return;
      const stageElapsed = elapsed - stageStartElapsedRef.current;
      const current = currentPlan.stages[stageIndexRef.current];
      if (current && stageElapsed >= current.seconds) {
        const next = stageIndexRef.current + 1;
        stageIndexRef.current = next;
        stageStartElapsedRef.current = elapsed;
        setStageIndex(next);
        setStageElapsedSeconds(0);
        beep();
        vibrate();
        return;
      }
      setStageElapsedSeconds(Math.max(0, stageElapsed));
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [status, movingElapsed]);

  const start = useCallback(
    (nextPlanId: string) => {
      clearWatch();
      distanceRef.current = 0;
      pointsRef.current = [];
      splitsRef.current = [];
      lastPointRef.current = null;
      paceWindowRef.current = [];
      splitDistanceRef.current = 0;
      splitStartElapsedRef.current = 0;
      stageIndexRef.current = 0;
      stageStartElapsedRef.current = 0;
      pausedTotalMsRef.current = 0;
      pauseStartedMsRef.current = null;
      startedMsRef.current = Date.now();
      startedAtRef.current = new Date().toISOString();
      lastPushRef.current = 0;
      planRef.current = findPlan(nextPlanId);
      statusRef.current = 'running';

      setPlanId(nextPlanId);
      setStatus('running');
      setPoints([]);
      setSplits([]);
      setDistance(0);
      setElapsedSeconds(0);
      setSplitProgress(0);
      setCurrentPace(null);
      setStageIndex(0);
      setStageElapsedSeconds(0);
      setFinished(null);
      setGps((prev) => ({
        ...prev,
        ready: false,
        accuracy: null,
        /* 还没申请就能判定的两类原因：非 HTTPS / 设备不支持 */
        kind: initialPermissionKind(prev.supported),
        error: null,
      }));

      startWatch();
      void requestWakeLock();
    },
    [clearWatch, requestWakeLock, startWatch]
  );

  /** 用户改完站点设置后重新申请定位 */
  const retryGps = useCallback(() => {
    setGps((prev) => ({ ...prev, kind: initialPermissionKind(prev.supported), error: null }));
    clearWatch();
    if (statusRef.current === 'running') startWatch();
  }, [clearWatch, startWatch]);

  /** 选择「只记时长，继续」：收起提示，记录不受影响 */
  const dismissGpsNotice = useCallback(() => {
    setGps((prev) => ({ ...prev, kind: null, error: null }));
  }, []);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running') return;
    pauseStartedMsRef.current = Date.now();
    statusRef.current = 'paused';
    setStatus('paused');
    setElapsedSeconds(movingElapsed());
    clearWatch();
  }, [clearWatch, movingElapsed]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    const pausedAt = pauseStartedMsRef.current;
    if (pausedAt !== null) pausedTotalMsRef.current += Date.now() - pausedAt;
    pauseStartedMsRef.current = null;
    statusRef.current = 'running';
    setStatus('running');
    startWatch();
    void requestWakeLock();
  }, [requestWakeLock, startWatch]);

  const stop = useCallback((): RunResult => {
    const elapsed = movingElapsed();
    clearWatch();
    releaseWakeLock();
    statusRef.current = 'finished';
    setStatus('finished');

    const finalSplits = splitsRef.current.slice();
    if (splitDistanceRef.current >= 20) {
      finalSplits.push({
        seq: finalSplits.length + 1,
        distanceMeters: Math.round(splitDistanceRef.current),
        durationSeconds: Math.max(1, Math.round(elapsed - splitStartElapsedRef.current)),
      });
    }

    let upload = simplifyPath(pointsRef.current, 8);
    if (upload.length > MAX_UPLOAD_POINTS) {
      const step = Math.ceil(upload.length / MAX_UPLOAD_POINTS);
      upload = upload.filter((_, index) => index % step === 0 || index === upload.length - 1);
    }

    const result: RunResult = {
      planId: planRef.current.id,
      startedAt: startedAtRef.current ?? new Date(Date.now() - elapsed * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      durationSeconds: Math.max(1, Math.round(elapsed)),
      distanceMeters: Math.round(distanceRef.current),
      calories: estimateCalories(distanceRef.current),
      points: upload,
      splits: finalSplits,
    };

    setSplits(finalSplits);
    setDistance(result.distanceMeters);
    setElapsedSeconds(result.durationSeconds);
    setFinished(result);
    return result;
  }, [clearWatch, movingElapsed, releaseWakeLock]);

  const reset = useCallback(() => {
    clearWatch();
    releaseWakeLock();
    statusRef.current = 'idle';
    startedMsRef.current = null;
    startedAtRef.current = null;
    pausedTotalMsRef.current = 0;
    pauseStartedMsRef.current = null;
    distanceRef.current = 0;
    pointsRef.current = [];
    splitsRef.current = [];
    lastPointRef.current = null;
    paceWindowRef.current = [];
    splitDistanceRef.current = 0;
    splitStartElapsedRef.current = 0;
    stageIndexRef.current = 0;
    stageStartElapsedRef.current = 0;

    setStatus('idle');
    setPoints([]);
    setSplits([]);
    setDistance(0);
    setElapsedSeconds(0);
    setSplitProgress(0);
    setCurrentPace(null);
    setStageIndex(0);
    setStageElapsedSeconds(0);
    setFinished(null);
    setGps((prev) => ({ ...prev, ready: false, accuracy: null, error: null, kind: null }));
  }, [clearWatch, releaseWakeLock]);

  useEffect(
    () => () => {
      clearWatch();
      releaseWakeLock();
    },
    [clearWatch, releaseWakeLock]
  );

  const avgPace = distanceMeters > 0 ? elapsedSeconds / (distanceMeters / 1000) : null;
  const stage: RunStage | null = plan.stages[stageIndex] ?? null;
  const stageRemainingSeconds = stage ? Math.max(0, stage.seconds - stageElapsedSeconds) : 0;
  const planTotal = planTotalSeconds(plan);
  const completedStageSeconds = plan.stages
    .slice(0, stageIndex)
    .reduce((sum, item) => sum + item.seconds, 0);
  const planProgress =
    planTotal > 0 ? Math.min(1, (completedStageSeconds + stageElapsedSeconds) / planTotal) : 0;

  return useMemo(
    () => ({
      plan,
      status,
      elapsedSeconds,
      distanceMeters,
      currentPace,
      avgPace,
      points,
      splits,
      splitProgress,
      stage,
      stageIndex,
      stageRemainingSeconds,
      planProgress,
      gps,
      finished,
      start,
      pause,
      resume,
      stop,
      reset,
      retryGps,
      dismissGpsNotice,
    }),
    [
      plan,
      status,
      elapsedSeconds,
      distanceMeters,
      currentPace,
      avgPace,
      points,
      splits,
      splitProgress,
      stage,
      stageIndex,
      stageRemainingSeconds,
      planProgress,
      gps,
      finished,
      start,
      pause,
      resume,
      stop,
      reset,
      retryGps,
      dismissGpsNotice,
    ]
  );
}

export type RunTracker = ReturnType<typeof useRunTracker>;
