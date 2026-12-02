import { isNative } from './native';

/**
 * 音频地址基址（唯一出口）。
 *
 * 「内置」与「CDN」本来就是同一段代码：差别只在 AUDIO_BASE 指向安装包 assets 还是远端。
 * 安装包不再携带整册音频之后，native 包必须由构建期变量指到 CDN——否则要出个不能播的 APK。
 *
 * 单独成文件而不是写进 ieltsAudio.ts，是为了打断
 * `ieltsAudio → audioCache → ieltsAudio` 的环形依赖（Vite/Rollup 对 const 的 TDZ 很敏感）。
 */
const rawBase = (import.meta.env.VITE_IELTS_AUDIO_BASE as string | undefined) ?? '';

/** 去掉结尾斜杠；未配置时退回 `/ielts-audio`（只在网页版有意义） */
export const AUDIO_BASE = (rawBase || '/ielts-audio').replace(/\/+$/, '');

/** 构建期是否真的配了 VITE_IELTS_AUDIO_BASE（不是退回默认值） */
export const hasAudioBase = rawBase.trim().length > 0;

/** native 包若没配 CDN，必须在构建期就失败，而不是出个不能播的 APK */
export function assertAudioBaseConfigured(): void {
  if (isNative() && !hasAudioBase) {
    throw new Error(
      'VITE_IELTS_AUDIO_BASE 未配置：按册下载与在线回退都需要它（见 client/.env.example）'
    );
  }
}

export function audioUrl(file: string): string {
  return `${AUDIO_BASE}/${file.replace(/^\/+/, '')}`;
}

/** 某一册的 zip 地址：base 只来自环境变量，zipPath 只来自 audioConfig */
export function audioZipUrl(zipPath: string): string {
  return `${AUDIO_BASE}/${zipPath.replace(/^\/+/, '')}`;
}
