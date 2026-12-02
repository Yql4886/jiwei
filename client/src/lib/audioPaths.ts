import { Directory } from '@capacitor/filesystem';
import type { AudioBookSpec } from './audioConfig';

/**
 * 私有目录路径规划（Android: Directory.Data = Context.getFilesDir()）。
 *
 * files/
 * └── ielts-audio/
 *     ├── zips/book-06.zip                 下载落点（AUDIO_KEEP_ZIP=false 时解压后删除）
 *     ├── .staging/book-06-<ts>/            解压临时区（成功即整体 rename 或删除）
 *     │   └── book-06/test-1/section-1.mp3
 *     └── books/book-06/                    正式缓存（播放只认这里）
 *         └── test-1/section-1.mp3 …
 *
 * 所有路径都是**相对 Directory.Data** 的，只有两处例外：
 * - 下载插件的 destination 要带 `files/` 前缀（androidHttpEngine:'auto' 才会写进私有内部存储）；
 * - Zip 插件要 `file://` 绝对 URI，用 Filesystem.getUri() 现取。
 */
export const DATA = Directory.Data;

export const AUDIO_ROOT = 'ielts-audio';
export const BOOKS_DIR = `${AUDIO_ROOT}/books`;
export const ZIPS_DIR = `${AUDIO_ROOT}/zips`;
export const STAGING_DIR = `${AUDIO_ROOT}/.staging`;

/** 下载插件落点：files/… 前缀 + 'auto' → OkHttp → 应用私有内部存储，无需任何存储权限 */
export function zipDestination(spec: AudioBookSpec): string {
  return `files/${zipRelPath(spec)}`;
}

/** 相对 Directory.Data 的 zip 路径，供 Filesystem.stat / deleteFile 用 */
export function zipRelPath(spec: AudioBookSpec): string {
  return `${ZIPS_DIR}/${spec.rootDir}.zip`;
}

/** 正式缓存目录，例如 ielts-audio/books/book-06 */
export function bookRelDir(rootDir: string): string {
  return `${BOOKS_DIR}/${rootDir}`;
}

/**
 * 播放探测路径。
 *
 * file 本身就是 `book-06/test-1/section-1.mp3`，与解压后的相对布局完全一致，
 * 所以本地路径 = `ielts-audio/books/${file}`，不需要再映射一次，也不容易写错。
 */
export function cachedFileRelPath(file: string): string {
  return `${BOOKS_DIR}/${file.replace(/^\/+/, '')}`;
}

/** 解压临时区：与正式目录同一文件系统，保证 rename 原子 */
export function stagingRelDir(rootDir: string, stamp: number): string {
  return `${STAGING_DIR}/${rootDir}-${stamp}`;
}
