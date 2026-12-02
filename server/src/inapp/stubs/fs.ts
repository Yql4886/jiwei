/**
 * `fs` 桩：App 内没有文件系统（数据落在 IndexedDB）。
 * `db.ts` 只在 `createDb()`（服务端路径）里用 fs，App 内不会走到；
 * 这里给出最小实现，保证模块能被解析、且被误用时行为可解释。
 */
export function existsSync(_path: string): boolean {
  return false;
}

export function mkdirSync(_path: string, _options?: unknown): void {
  // App 内没有目录概念：静默忽略（调用方 createDb 不会被走到）
}

export function readFileSync(_path: string): never {
  throw new Error('App 内没有文件系统');
}

export default { existsSync, mkdirSync, readFileSync };
