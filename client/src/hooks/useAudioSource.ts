import { useEffect, useState } from 'react';
import { resolveAudioSrc, type AudioOrigin } from '../lib/ieltsAudio';

export interface AudioSource {
  /** 可播放的地址：私有目录是 convertFileSrc 的 https://localhost/…，本地导入是 blob:，CDN 是 http(s) */
  src: string | null;
  from: AudioOrigin | null;
  loading: boolean;
}

/**
 * 解析一段音频的播放地址。
 *
 * 为什么不是一个同步函数：缓存探测要跨桥 stat，本地导入的音轨存在 IndexedDB 里，两者都是异步的。
 * 这里统一成「先查私有目录缓存、再查本地库、最后回 CDN」，并在卸载时释放 blob URL（否则内存泄漏）。
 * `from === 'cache'` / `'cdn'` 都不创建 blob，所以清理逻辑与改造前一致。
 *
 * `nonce` 只用于「本地文件损坏、要求重解析」：页面把它 +1，effect 重跑一次，
 * 配合 `invalidateAudioPaths()` 就能从 cache 掉到 library / cdn。
 */
export function useAudioSource(
  file: string | null | undefined,
  nonce = 0
): AudioSource {
  const [state, setState] = useState<AudioSource>({ src: null, from: null, loading: Boolean(file) });

  useEffect(() => {
    if (!file) {
      setState({ src: null, from: null, loading: false });
      return;
    }
    let alive = true;
    let created: string | null = null;
    setState({ src: null, from: null, loading: true });

    void resolveAudioSrc(file).then((resolved) => {
      if (!alive) {
        if (resolved.from === 'library') URL.revokeObjectURL(resolved.src);
        return;
      }
      if (resolved.from === 'library') created = resolved.src;
      setState({ src: resolved.src, from: resolved.from, loading: false });
    });

    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [file, nonce]);

  return state;
}
