import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';

/**
 * 朗读文本。
 *
 * Web（桌面 Chrome/Edge）：走 Web Speech API。
 * App（Android WebView）：**必须走原生 TTS** —— WebView 不实现 speechSynthesis，
 * 调用后静默失败，表现为「点喇叭没有声音」。
 */
interface SpeakPlugin {
  speak(options: { text: string; lang?: string }): Promise<void>;
  stop(): Promise<void>;
}

const Speak = registerPlugin<SpeakPlugin>('Speak');

/** 返回是否成功发起朗读（false 表示当前环境不支持，调用方可给提示） */
export async function speakText(text: string, lang = 'en-US'): Promise<boolean> {
  const trimmed = text.trim();
  if (!trimmed) return false;

  if (isNative()) {
    try {
      await Speak.speak({ text: trimmed, lang });
      return true;
    } catch {
      return false;
    }
  }

  try {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = lang;
    utterance.rate = 0.92;
    synth.cancel();
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/** 停止当前朗读（切词时避免两个声音叠在一起） */
export async function stopSpeaking(): Promise<void> {
  if (isNative()) {
    try {
      await Speak.stop();
    } catch {
      /* 忽略 */
    }
    return;
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* 忽略 */
  }
}
