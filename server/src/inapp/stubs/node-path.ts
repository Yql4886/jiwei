/**
 * `node:path` / `path` 桩（最小可用实现）。
 *
 * 为什么不是空模块：PGlite 的 `dist/fs/nodefs.js`（Node 文件系统后端）在浏览器打包时也会被
 * 一起打进来，它从 `path` 里 import `resolve`/`join`。不给实现的话，打包器会把它换成
 * `__vite-browser-external`（undefined），留下一个「将来某天被调用就炸」的隐患（实测构建日志里
 * 已有 "resolve/join is not exported by __vite-browser-external" 警告）。
 *
 * App 内不会用到 NodeFS（用的是 IndexedDB），所以这里给纯字符串实现即可，永远不碰真实文件系统。
 */
export function join(...parts: string[]): string {
  return parts
    .filter((part) => part !== '')
    .join('/')
    .replace(/\/{2,}/g, '/');
}

export function resolve(...parts: string[]): string {
  const joined = join(...parts);
  return joined.startsWith('/') ? joined : `/${joined}`;
}

export function dirname(input: string): string {
  const index = input.lastIndexOf('/');
  return index <= 0 ? '.' : input.slice(0, index);
}

export function basename(input: string, ext?: string): string {
  const name = input.slice(input.lastIndexOf('/') + 1);
  if (ext && name.endsWith(ext)) return name.slice(0, -ext.length);
  return name;
}

export function extname(input: string): string {
  const name = basename(input);
  const index = name.lastIndexOf('.');
  return index <= 0 ? '' : name.slice(index);
}

export function isAbsolute(input: string): boolean {
  return input.startsWith('/');
}

export function relative(from: string, to: string): string {
  const fromParts = resolve(from).split('/').filter(Boolean);
  const toParts = resolve(to).split('/').filter(Boolean);
  let same = 0;
  while (same < fromParts.length && fromParts[same] === toParts[same]) same++;
  const up = new Array(fromParts.length - same).fill('..');
  return [...up, ...toParts.slice(same)].join('/');
}

export const sep = '/';
export const posix = { join, resolve, dirname, basename, extname, isAbsolute, relative, sep };

export default { join, resolve, dirname, basename, extname, isAbsolute, relative, sep, posix };
