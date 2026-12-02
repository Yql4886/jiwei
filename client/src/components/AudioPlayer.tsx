import { useCallback, useEffect, useRef, useState } from 'react';
import { Gauge, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import type { AudioOrigin } from '../lib/ieltsAudio';

/**
 * 听力音频播放器（D-15）。
 *
 * 需要覆盖的四件事：
 * 1. 播放 / 暂停 / 拖动进度；
 * 2. 后台与锁屏继续播放 —— 用 MediaSession 把音频接入系统媒体控制，
 *    这样通知栏与锁屏都能看到进度并控制；WebView 里的 `<audio>` 在页面可见性变化时
 *    不会被自动暂停（浏览器不会因为切后台就停播有声音的媒体）；
 * 3. 精听用的变速与 ±15 秒；
 * 4. 出错要说清原因（文件缺失 / 浏览器不支持），不要出现「点了没反应」。
 */

const RATES = [0.75, 1, 1.25, 1.5] as const;

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface AudioPlayerProps {
  src: string;
  title: string;
  subtitle?: string;
  /** 这段音频的来源（cache / library / cdn），只用于出错时说清原因 */
  from?: AudioOrigin | null;
  /** 记住每段音频的播放进度（可选） */
  storageKey?: string;
  /** 元数据就绪后自动播放（整套连播时用） */
  autoPlay?: boolean;
  /** 播完回调：整套连播据此切到下一节 */
  onEnded?: () => void;
  /** <audio> 报错：页面据此清掉本地记忆并重解析（本地文件损坏时切回在线） */
  onSourceError?: (from: AudioOrigin | null) => void;
}

/** 出错文案要说清「是本地文件坏了，还是网络/CDN 不通」——三种来源的处置完全不同 */
function errorMessageFor(from?: AudioOrigin | null): string {
  if (from === 'cache') {
    return '本地缓存文件损坏，已切回在线；可以到「设置 → 雅思音频库」重新下载本册';
  }
  if (from === 'cdn') {
    return '在线音频没能加载：检查网络，或先在「设置 → 雅思音频库」下载本册';
  }
  if (from === 'library') {
    return '本地导入的音频读不出来，删掉这一册重新导入即可';
  }
  return '音频没能加载：文件可能不在本地，也没能连上在线地址';
}

export default function AudioPlayer({
  src,
  title,
  subtitle,
  from,
  storageKey,
  autoPlay,
  onEnded,
  onSourceError,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [rate, setRate] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /* 恢复上次进度：精听时用户经常一段听几遍，能接着听体验更好 */
  useEffect(() => {
    if (!storageKey) return;
    const el = audioRef.current;
    if (!el) return;
    const saved = Number(localStorage.getItem(storageKey) ?? '');
    if (Number.isFinite(saved) && saved > 5) {
      try {
        el.currentTime = saved;
      } catch {
        /* 元数据还没加载时忽略 */
      }
    }
  }, [storageKey]);

  const persist = useCallback(() => {
    if (!storageKey) return;
    const el = audioRef.current;
    if (!el) return;
    try {
      localStorage.setItem(storageKey, String(Math.floor(el.currentTime)));
    } catch {
      /* 隐私模式下忽略 */
    }
  }, [storageKey]);

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    setError(null);
    if (el.paused) {
      setLoading(true);
      try {
        await el.play();
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : String(reason);
        setError(
          /not.?supported/i.test(message)
            ? '这台设备解不了这个格式，试试换一段音频'
            : '播放被系统拦住了，再点一次试试'
        );
      } finally {
        setLoading(false);
      }
    } else {
      el.pause();
      persist();
    }
  }, [persist]);

  const seekBy = useCallback((delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    try {
      el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
    } catch {
      /* 元数据未就绪 */
    }
  }, []);

  const cycleRate = useCallback(() => {
    const el = audioRef.current;
    const index = RATES.indexOf(rate as (typeof RATES)[number]);
    const next = RATES[(index + 1) % RATES.length];
    setRate(next);
    if (el) el.playbackRate = next;
  }, [rate]);

  /* MediaSession：通知栏 / 锁屏的播放控制，也是「退到后台继续播放」的关键 */
  useEffect(() => {
    const el = audioRef.current;
    if (!el || typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = new MediaMetadata({
        title,
        artist: subtitle ?? '剑桥雅思听力',
        album: '积微 · 雅思听力',
      });
    } catch {
      /* 部分 WebView 不支持 MediaMetadata 构造 */
    }

    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void el.play()],
      ['pause', () => el.pause()],
      ['seekbackward', (details) => seekBy(-(details.seekOffset ?? 15))],
      ['seekforward', (details) => seekBy(details.seekOffset ?? 15)],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') {
            try {
              el.currentTime = details.seekTime;
            } catch {
              /* 忽略 */
            }
          }
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        /* 不支持的动作忽略 */
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          /* 忽略 */
        }
      }
    };
  }, [title, subtitle, seekBy]);

  return (
    <div className="audio-player glass-card">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        playsInline
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration || 0);
          event.currentTarget.playbackRate = rate;
          /* 整套连播：上一节播完自动切到下一节后，这里接着播。
             自动播放被拦时不报错，页面会给「点播放继续」的提示。 */
          if (autoPlay) {
            setLoading(true);
            void event.currentTarget
              .play()
              .catch(() => setError('自动播放被拦住，点「播放」继续下一节'))
              .finally(() => setLoading(false));
          }
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          persist();
        }}
        onEnded={() => {
          setPlaying(false);
          persist();
          onEnded?.();
        }}
        onError={() => {
          setError(errorMessageFor(from));
          onSourceError?.(from ?? null);
        }}
      />

      <div className="audio-head">
        <div className="audio-titles">
          <strong>{title}</strong>
          {subtitle && <span className="muted">{subtitle}</span>}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-small audio-rate"
          onClick={cycleRate}
          aria-label={`播放速度，当前 ${rate} 倍`}
        >
          <Gauge size={16} aria-hidden="true" />
          {rate}×
        </button>
      </div>

      <div className="audio-progress-row">
        <span className="num audio-time">{formatClock(current)}</span>
        <input
          className="audio-scrub"
          type="range"
          min={0}
          max={Math.max(1, Math.floor(duration))}
          step={1}
          value={Math.floor(current)}
          aria-label="播放进度"
          onChange={(event) => {
            const el = audioRef.current;
            if (!el) return;
            const next = Number(event.target.value);
            try {
              el.currentTime = next;
              setCurrent(next);
            } catch {
              /* 忽略 */
            }
          }}
        />
        <span className="num audio-time">{formatClock(duration)}</span>
      </div>

      <div className="audio-controls">
        <button
          type="button"
          className="icon-button"
          onClick={() => seekBy(-15)}
          aria-label="后退 15 秒"
        >
          <RotateCcw size={20} />
        </button>
        <button
          type="button"
          className="btn btn-primary audio-play"
          onClick={() => void toggle()}
          aria-busy={loading}
        >
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          {loading ? '加载中…' : playing ? '暂停' : '播放'}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => seekBy(15)}
          aria-label="前进 15 秒"
        >
          <RotateCw size={20} />
        </button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
