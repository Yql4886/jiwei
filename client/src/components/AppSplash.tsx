import { useEffect, useRef, useState } from 'react';
import Sprout from './Sprout';
import { splashVideoVersion } from '../lib/appVersion';

/**
 * App 内启动页（附录 B §5.2 / §5.3）
 *
 * 结构：一层 3D 静态页（9:20 静帧，cover 铺满）+ DOM 字标 + 进度线；
 *       首次安装 / 更新后再叠一层 1.8s 静音视频，可点击跳过。
 *
 * 为什么字标是 DOM 而不是烘进图里（附录 B §3.3 / §5.4）：
 * 3D 图不承担文字，字标才能保证清晰、可访问、以后改文案不用重出资产。
 *
 * 时序契约（与 v1.1 一致，首次视频另算）：
 *   · 日常：最短 700ms / 上限 1800ms
 *   · 首次：最短 1800ms / 上限 2500ms（视频不参与数据就绪判断）
 *   · 进度线 900ms 走到 90% 停住；>2s 出「正在准备本地数据…」；离场 240ms 交叉淡出
 *   · 计时以 performance.now()（导航起点）为基准 —— 慢设备上 React 首帧可能要 2s，
 *     从挂载开始算会把启动页拖到 4s，反而更慢。
 *
 * 视频永远只是这一层里的一个 <video>：不改原生启动主题、不加 VideoView / SplashActivity
 * （附录 B §1.2 / §5.4）。失败、减少动态、省流量模式一律回落到静态页。
 */

const MIN_VISIBLE = 700;
const READY_TIMEOUT = 1800;
/** 首次（含视频）的最短停留；首播的离场由视频结束决定 */
const MIN_VISIBLE_FIRST = 1800;
/** 视频开始后多久必须放行（防解码卡死） */
const VIDEO_GUARD_AFTER_START = 2400;
const SLOW_HINT_AT = 2000;
const LEAVE_MS = 240;
/** 视频层在这个时间内还没 canplay 就放弃，直接静态页（不阻塞启动） */

const VIDEO_SEEN_KEY = 'jiwei.splashVideo.seen';

const IMG_SRC = '/assets/splash-3d.webp';
/** 首次启动片：WebM(VP9) 主用，MP4(H.264) 兜底（见下方 blob 加载注释） */
const VIDEO_SOURCES = ['/assets/splash-3d.webm', '/assets/splash-3d.mp4'];
const POSTER_SRC = '/assets/splash-3d-first.png';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isSaveData(): boolean {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

function readSeen(): string | null {
  try {
    return localStorage.getItem(VIDEO_SEEN_KEY);
  } catch {
    return null;
  }
}

function markSeen(version: string): void {
  try {
    localStorage.setItem(VIDEO_SEEN_KEY, version);
  } catch {
    /* 隐私模式写不进去，忽略 */
  }
}

/**
 * 启动页期间，把 theme-color 也刷成 #0B2426。
 *
 * 为什么：ColorOS / Android 的系统导航条区域不在 WebView 内，它用的是
 * `theme-color` 的底色（平时是页面底 #0E1414 / #F7F9F9）。启动页铺满 3D 静帧时，
 * 底部会露出 30dp 的页面底色，形成一道明显的横条。
 * 这里只改这一段时间的值，离场时按当前主题还原。
 */
function useSplashThemeColor(): void {
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    root.dataset.splash = '1';
    meta?.setAttribute('content', '#0b2426');
    return () => {
      delete root.dataset.splash;
      const dark = root.dataset.theme === 'dark';
      meta?.setAttribute('content', dark ? '#0e1414' : '#f7f9f9');
    };
  }, []);
}

export default function AppSplash() {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [slow, setSlow] = useState(false);
  const [flat, setFlat] = useState(false);
  /** pending = 版本号 / 媒体偏好还没判定完，此时先不起计时器 */
  const [videoDecision, setVideoDecision] = useState<'pending' | 'play' | 'none'>('pending');
  const [videoVisible, setVideoVisible] = useState(false);
  /** blob URL（见下方说明：直连 URL 在 WebView 里会 MediaError 4） */
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoDoneRef = useRef(false);
  /** 导航起点（毫秒）：所有时长都以它为基准，慢设备挂载晚也不会把预算算重 */
  const startRef = useRef(performance.now());

  useSplashThemeColor();

  /* ── 视频该不该播：版本号 + 减少动态 + 省流量 ── */
  useEffect(() => {
    let alive = true;
    void splashVideoVersion().then((version) => {
      if (!alive) return;
      const seen = readSeen();
      const shouldPlay = seen !== version && !prefersReducedMotion() && !isSaveData();
      setVideoDecision(shouldPlay ? 'play' : 'none');
    });
    return () => {
      alive = false;
    };
  }, []);

  /**
   * 视频用 fetch → Blob → objectURL 播放，而**不是**直接把资源路径塞给 <video src>。
   *
   * 坑 1（真机实测，PDVM00 / Android 11 / Capacitor 8）：直连 URL 时 WebView 的媒体
   * 加载器会带 `Range: bytes=0-` 请求，而 Capacitor 的本地资源服务不支持分段，
   * <video> 直接抛 `MediaError 4`。用 fetch 拿完整字节再交给 blob URL 就没有分段协商。
   *
   * 坑 2：这台机器的 H.264 硬件解码器最大高度约 1088，720×1600 的 MP4 解不了
   * （`loadedmetadata` 后立刻 error 4），而同尺寸的 **VP9 WebM 走软解正常播放**。
   * 所以按 WEBM → MP4 顺序试；两个都失败就静默回落到静态页。
   */
  useEffect(() => {
    if (videoDecision !== 'play') return;
    let cancelled = false;
    let objectUrl: string | null = null;

    const load = async () => {
      for (const src of VIDEO_SOURCES) {
        try {
          const res = await fetch(src);
          if (!res.ok) continue;
          const blob = await res.blob();
          if (cancelled) return;
          objectUrl = URL.createObjectURL(blob);
          setVideoSrc(objectUrl);
          setVideoVisible(true);
          return;
        } catch {
          /* 换下一个源 */
        }
      }
      if (!cancelled) setVideoDecision('none');
    };
    void load();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [videoDecision]);

  /* ── 启动页时序（等视频判定完成后再启动，否则首次会按普通时长提前离场） ── */
  useEffect(() => {
    if (videoDecision === 'pending') return;
    const elapsed = startRef.current;
    const firstRun = videoDecision === 'play';
    const minWaitTotal = firstRun ? MIN_VISIBLE_FIRST : MIN_VISIBLE;
    let ready = false;
    let visibleTimer: number | undefined;
    let dataReady = false;

    const leave = () => {
      if (ready) return;
      ready = true;
      setLeaving(true);
      window.setTimeout(() => setGone(true), LEAVE_MS);
    };

    const tryLeave = () => {
      /* 视频还在播就不走 —— 真机上 1.8s 的片子如果被「最短停留」直接切掉，
         用户只看到半段，而且 onEnded 不触发、下次还会重播。 */
      if (firstRun && videoVisible && !videoDoneRef.current) return;
      /* 视频结束后**不再等数据**：首播只把启动页延长到片子放完，
         剩下的加载交给后面的骨架屏（带「正在准备本地数据…」），
         否则慢设备上品牌页会一直盖到数据就绪（实测 8-10 秒）。 */
      if (!dataReady && !videoDoneRef.current) return;
      const now = performance.now();
      const wait = Math.max(0, minWaitTotal - (now - elapsed));
      if (wait > 0) {
        if (visibleTimer) window.clearTimeout(visibleTimer);
        visibleTimer = window.setTimeout(leave, wait);
      } else {
        leave();
      }
    };

    const onReady = () => {
      dataReady = true;
      tryLeave();
    };
    const onVideoDone = () => {
      videoDoneRef.current = true;
      tryLeave();
    };

    window.addEventListener('jiwei:ready', onReady, { once: true });
    window.addEventListener('jiwei:splash-video-done', onVideoDone);
    /* Shell 在挂载前就绪的情况（热启动 / 缓存命中）：事件已经错过，主动探测一次 */
    const armed = window.setTimeout(() => {
      if ((window as { __jiweiReady?: boolean }).__jiweiReady) onReady();
    }, 60);

    /* 没有视频时的硬上限：日常 1.8s（附录 B §5.2）。
       首播不设这个上限 —— 它由「视频结束 / 跳过 / 保护计时器」三者之一放行，
       否则 1.8s 的片子会被 1.8s 的最短停留直接切断。 */
    const hideTimer = firstRun
      ? undefined
      : window.setTimeout(leave, Math.max(0, READY_TIMEOUT - elapsed));
    const slowTimer = window.setTimeout(() => setSlow(true), Math.max(0, SLOW_HINT_AT - elapsed));

    return () => {
      window.removeEventListener('jiwei:ready', onReady);
      window.removeEventListener('jiwei:splash-video-done', onVideoDone);
      if (visibleTimer) window.clearTimeout(visibleTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      window.clearTimeout(slowTimer);
      window.clearTimeout(armed);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoDecision]);

  /* 视频保护计时器：从视频真正开始播算起 2.4s 必须放行。
     防止解码卡住（真机上见过 MediaError 4 / 卡在首帧）把启动页挂死。 */
  useEffect(() => {
    if (!videoVisible) return;
    const timer = window.setTimeout(() => {
      videoDoneRef.current = true;
      window.dispatchEvent(new Event('jiwei:splash-video-done'));
    }, VIDEO_GUARD_AFTER_START);
    return () => window.clearTimeout(timer);
  }, [videoVisible]);

  /* 视频拿不到数据就退静态页（不阻塞启动）。
     ⚠️ 只看 readyState，**不要**监听 `stalled`：WebView 里 preload=auto 的媒体
     在拿到第一块数据前就会派发一次 stalled，把它当失败会让首次视频永远不播
     （真机实测：stalled 在 canplay 前 200ms 就来了）。 */
  useEffect(() => {
    if (!videoVisible) return;
    const timer = window.setTimeout(() => {
      const el = videoRef.current;
      if (!el || el.readyState < 2) fallbackToStatic('not-ready');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [videoVisible]);

  function fallbackToStatic(reason = 'unknown') {
    /* 首次视频是否真的播了，只能从真机日志确认（App 内没有别的出口） */
    console.warn('[splash] video layer closed:', reason);
    videoDoneRef.current = true;
    setVideoVisible(false);
    window.dispatchEvent(new Event('jiwei:splash-video-done'));
  }

  function skipVideo() {
    if (!videoVisible || videoDoneRef.current) return;
    const el = videoRef.current;
    if (el) {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        /* 某些 WebView 在未就绪时赋值会抛，忽略 */
      }
    }
    void splashVideoVersion().then(markSeen);
    fallbackToStatic();
  }

  if (gone) return null;

  return (
    <div
      className={`app-splash${leaving ? ' leaving' : ''}${videoDecision === 'play' ? ' first-run' : ''}`}
      role="status"
      aria-label="积微正在启动"
      /* 点击任意位置跳过首次视频（附录 B §5.3） */
      onClick={videoDecision === 'play' ? skipVideo : undefined}
    >
      <div className="app-splash-media">
        {!flat ? (
          <img
            className="app-splash-still"
            src={IMG_SRC}
            alt=""
            aria-hidden="true"
            decoding="async"
            onError={() => setFlat(true)}
          />
        ) : (
          /* 回滚路径：3D 资产缺失 / 解码失败时退回 v1.1 的扁平小苗 */
          <div className="app-splash-flat" aria-hidden="true">
            <span className="app-splash-halo" />
            <Sprout stage={4} size={120} />
          </div>
        )}

        {videoSrc && (
          <video
            ref={videoRef}
            className="app-splash-video"
            src={videoSrc}
            poster={POSTER_SRC}
            muted
            playsInline
            autoPlay
            preload="auto"
            aria-hidden="true"
            onEnded={() => {
              void splashVideoVersion().then(markSeen);
              fallbackToStatic('ended');
            }}
            onError={(e) => fallbackToStatic('error:' + (e.currentTarget.error?.code ?? '?'))}
          />
        )}
      </div>

      {/* 字标与进度线是 DOM：3D 图里不放文字（附录 B §3.3） */}
      <p className="app-splash-word">积微</p>
      <div className="app-splash-progress" aria-hidden="true">
        <span />
      </div>
      {slow && <p className="app-splash-hint">正在准备本地数据…</p>}
      {videoVisible && <p className="app-splash-skip">点击跳过</p>}
    </div>
  );
}
