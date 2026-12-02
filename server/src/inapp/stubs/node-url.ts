/**
 * `node:url` 桩：`db.ts` 顶层用它算默认数据目录。
 * App 内没有 `file://` 语义（PGlite 落 IndexedDB），这里返回一个稳定的占位字符串即可 —— 该值不会被真正使用。
 */
export function fileURLToPath(url: string | URL): string {
  if (typeof url === 'string') return url.replace(/^file:\/\//, '');
  return decodeURIComponent(url.pathname);
}

export function pathToFileURL(path: string): URL {
  return new URL(`file://${path}`);
}

export default { fileURLToPath, pathToFileURL };
