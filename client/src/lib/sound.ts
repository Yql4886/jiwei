/**
 * 声音与振动。
 *
 * 浏览器/WebView 的自动播放策略要求音频上下文**由用户手势创建或恢复**，
 * 所以这里保留一个单例上下文：开始计时那次点击（用户手势）里调 `primeAudio()` 预热，
 * 到点时才可能在后台跑起来。预热失败时 `isAudioReady()` 返回 false，
 * 调用方就**不要**取消系统通知 —— 宁可让系统响，也不要静默。
 */

type AudioCtor = typeof AudioContext;

let context: AudioContext | null = null;
let ready = false;

function getContext(): AudioContext | null {
  if (context) return context;
  const Ctor: AudioCtor | undefined =
    typeof window === 'undefined'
      ? undefined
      : window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

/**
 * 在用户手势里预热音频上下文。
 * 返回 true 表示「到点时大概率能出声」，页面据此决定前台是否取消系统通知。
 */
export function primeAudio(): boolean {
  const ctx = getContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    ready = ctx.state !== 'closed';
  } catch {
    ready = false;
  }
  return ready;
}

export function isAudioReady(): boolean {
  return ready && context !== null && context.state !== 'closed';
}

/** 一段短促的双音提示（不需要任何音频文件，Web 与原生壳都能用） */
export function playChime(): boolean {
  const ctx = getContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const notes: [number, number][] = [
      [880, 0],
      [1174.66, 0.18],
    ];
    for (const [freq, offset] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const startAt = now + offset;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.45);
      osc.start(startAt);
      osc.stop(startAt + 0.5);
    }
    ready = true;
    return true;
  } catch {
    return false;
  }
}

/** 兼容旧调用点：语义等同于 playChime() */
export function beep() {
  playChime();
}

export function vibrate() {
  if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([160, 80, 160]);
}

/** 轻触反馈：默认 10ms。不支持震动的设备（含 iOS WebView）静默跳过 */
export function tap(ms = 10) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
}
