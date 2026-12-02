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
import {
  drainBufferedPoints,
  ensureBatteryWhitelist,
  isLocationEnabled,
  nativeLocationAvailable,
  openLocationSettings,
  startNativeWatch,
  updateRunNotice,
  type NativeWatchHandle,
} from '../lib/nativeLocation';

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
  /** 系统定位开关关着（App 形态才有意义）：轨迹不会记到，要引导用户去打开 */
  locationDisabled?: boolean;
  /** 最近一个点的精度超过门限：距离仅供参考（P1-04） */
  weakSignal?: boolean;
  /** 被丢弃的漂移点数（排查用） */
  droppedPoints?: number;
}

const MAX_POINTS = 20000;
const MAX_UPLOAD_POINTS = 3000;
/* 过滤参数（P1-04）：室内静止 2 分钟会累积 0.34km，根因是这几个门限都太宽。
   25m 是「GPS 还能用于跑步计距」的经验上限；6m/s ≈ 21.6km/h，普通人冲刺也到不了；
   最小位移按精度线性放大，避免静止时 3m 级抖动一路累加。 */
const ACCURACY_LIMIT = 25; // 米：超过这个精度不计入轨迹与距离，只提示信号弱
const MAX_SPEED = 6; // m/s（约 21.6 km/h）：超过视为定位漂移
const MIN_STEP_FLOOR = 3; // 米：最小位移下限
const WARMUP_SECONDS = 10; // 开始后 10 秒只画轨迹，不计距离与配速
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
  const pace = seconds / (meters / 1000);
  /* 30s/km 以下（约 120km/h）或 30min/km 以上都不可能是真实配速，
     以前会直接显示成 0'00"，看起来像坏了 */
  if (!Number.isFinite(pace) || pace < 30 || pace > 1800) return null;
  return pace;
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
  /** 上一个因超速被丢弃的点：连续两个点互相一致时，说明真的换位置了（GPS 跳变恢复） */
  const jumpRef = useRef<GeoPoint | null>(null);
  const splitDistanceRef = useRef(0);
  const splitStartElapsedRef = useRef(0);
  const paceWindowRef = useRef<{ d: number; e: number }[]>([]);
  const watchIdRef = useRef<number | null>(null);
  /** App 形态下的原生定位句柄（前台服务），与 watchId 二选一 */
  const nativeWatchRef = useRef<NativeWatchHandle | null>(null);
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
    const nativeWatch = nativeWatchRef.current;
    if (nativeWatch) {
      nativeWatchRef.current = null;
      void nativeWatch.stop();
    }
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
      const accuracy = point.accuracy ?? null;
      const weak = accuracy !== null && accuracy > ACCURACY_LIMIT;
      setGps((prev) => ({ ...prev, ready: true, accuracy, kind: null, weakSignal: weak }));
      /* 精度差到这个程度，那个点连「大概在哪」都不可信：只提示信号弱，不进轨迹 */
      if (weak) return;

      const last = lastPointRef.current;
      if (!last) {
        lastPointRef.current = point;
        pointsRef.current = [point];
        setPoints([point]);
        return;
      }

      const distance = haversineMeters(last, point);
      const seconds = (new Date(point.t).getTime() - new Date(last.t).getTime()) / 1000;
      if (seconds > 0 && distance / seconds > MAX_SPEED) {
        const candidate = jumpRef.current;
        if (candidate) {
          const candidateSeconds =
            (new Date(point.t).getTime() - new Date(candidate.t).getTime()) / 1000;
          const candidateSpeed =
            candidateSeconds > 0 ? haversineMeters(candidate, point) / candidateSeconds : Infinity;
          /* 连续两个点彼此一致：不是抖动，是真实位移（比如进隧道后重新定位）。
             以新点作为起点继续，不补这段距离。 */
          if (candidateSpeed <= MAX_SPEED) {
            jumpRef.current = null;
            lastPointRef.current = point;
            if (pointsRef.current.length < MAX_POINTS) pointsRef.current.push(point);
            setPoints(pointsRef.current.slice());
            return;
          }
        }
        jumpRef.current = point;
        setGps((prev) => ({ ...prev, droppedPoints: (prev.droppedPoints ?? 0) + 1 }));
        return;
      }
      jumpRef.current = null;

      /* 最小位移跟着精度走：5m 精度要求 3m，20m 精度要求 10m */
      const minStep = Math.max(MIN_STEP_FLOOR, (accuracy ?? 0) * 0.5);
      if (distance < minStep) return;

      const warmup = movingElapsed() < WARMUP_SECONDS;
      lastPointRef.current = point;
      if (pointsRef.current.length < MAX_POINTS) pointsRef.current.push(point);

      if (warmup) {
        /* 起步 10 秒只画轨迹：刚开跑时 GPS 常有一两个大跳，计进距离会虚增 */
        setPoints(pointsRef.current.slice());
        return;
      }

      distanceRef.current += distance;
      splitDistanceRef.current += distance;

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

  /** 浏览器定位（Web 与原生兜底共用） */
  const startWebWatch = useCallback(() => {
    if (!('geolocation' in navigator) || watchIdRef.current !== null) return;
    watchIdRef.current = navigator.geolocation.watchPosition(onPosition, onPositionError, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 20000,
    });
  }, [onPosition, onPositionError]);

  const startWatch = useCallback(() => {
    if (!('geolocation' in navigator)) return;

    /* App 形态：优先用原生前台服务定位 —— WebView 的 geolocation 在锁屏/切后台会被系统冻结，
       轨迹就断了。原生启动失败（无权限/服务被拒）时退回浏览器定位，保证功能不整块失效。 */
    if (nativeLocationAvailable()) {
      void startNativeWatch({
        onPoint: (point) =>
          onPosition({
            coords: {
              latitude: point.latitude,
              longitude: point.longitude,
              accuracy: point.accuracy ?? null,
              altitude: point.altitude ?? null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: point.timestamp,
          } as unknown as GeolocationPosition),
        onError: (message) => setGps((prev) => ({ ...prev, error: message, kind: 'transient' })),
      })
        .then((handle) => {
          nativeWatchRef.current = handle;
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : '原生定位启动失败，已退回浏览器定位';
          setGps((prev) => ({ ...prev, error: message, kind: 'transient' }));
          startWebWatch();
        });
      return;
    }

    startWebWatch();
  }, [onPosition, onPositionError, startWebWatch]);

  /** 系统定位关着时引导用户去打开（真机上不做这一步，轨迹永远是空的） */
  const openLocationSettingsForUser = useCallback(() => {
    void openLocationSettings();
  }, []);

  const checkLocationEnabled = useCallback(async () => {
    if (!nativeLocationAvailable()) return;
    const enabled = await isLocationEnabled();
    setGps((prev) => ({
      ...prev,
      locationDisabled: !enabled,
      error: enabled ? prev.error : '系统定位未开启，轨迹无法记录',
    }));
  }, []);

  // 计时 + 训练阶段推进
  useEffect(() => {
    if (status !== 'running' && status !== 'paused') return;
    let lastNoticeAt = 0;
    const tick = () => {
      const elapsed = movingElapsed();
      setElapsedSeconds(elapsed);

      /* 常驻通知每 5 秒同步一次实时数据（距离 + 时长）：
         固定文案的常驻通知是噪音，能看见「跑到哪了」才有意义 */
      const nowMs = Date.now();
      if (nowMs - lastNoticeAt > 5000) {
        lastNoticeAt = nowMs;
        const km = (distanceRef.current / 1000).toFixed(2);
        const total = Math.floor(elapsed);
        const clock = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
        void updateRunNotice(
          `${km} 公里 · ${clock}${statusRef.current === 'paused' ? ' · 已暂停' : ''}`
        );
      }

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
      // 保住后台进程（国产 ROM 会杀）+ 检查系统定位是否开着
      void ensureBatteryWhitelist();
      void checkLocationEnabled();
    },
    [checkLocationEnabled, clearWatch, requestWakeLock, startWatch]
  );

  /**
   * App 回到前台时补点：WebView 在后台可能被冻结，但原生服务仍在缓存定位点。
   * 与已处理点重复的会被距离过滤（<1.5m）丢弃，因此可以安全重复调用。
   */
  useEffect(() => {
    if (!nativeLocationAvailable()) return;
    let cancelled = false;
    let removeHandle: (() => Promise<void>) | null = null;
    void (async () => {
      try {
        const { App } = await import('@capacitor/app');
        const handle = await App.addListener('appStateChange', (state) => {
          if (!state.isActive || cancelled) return;
          void drainBufferedPoints().then((points) => {
            for (const point of points) {
              onPosition({
                coords: {
                  latitude: point.latitude,
                  longitude: point.longitude,
                  accuracy: point.accuracy ?? null,
                  altitude: point.altitude ?? null,
                  altitudeAccuracy: null,
                  heading: null,
                  speed: null,
                },
                timestamp: point.timestamp,
              } as unknown as GeolocationPosition);
            }
          });
        });
        removeHandle = () => handle.remove();
      } catch {
        /* 插件缺失时忽略 */
      }
    })();
    return () => {
      cancelled = true;
      void removeHandle?.();
    };
  }, [onPosition]);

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
      openLocationSettings: openLocationSettingsForUser,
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
      openLocationSettingsForUser,
    ]
  );
}

export type RunTracker = ReturnType<typeof useRunTracker>;
