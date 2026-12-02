/**
 * `fs/promises` 桩。
 *
 * 说明：PGlite 的 package.json 里 `browser` 字段已把 `fs/promises` 等映射为 false（空模块），
 * 这里再显式给一份，是为了不依赖打包器的 browser 字段实现细节 —— 一旦某个依赖真的调用它，
 * 会拿到一句明确的错误，而不是难以理解的 "undefined is not a function"。
 *
 * App 内没有文件系统：数据落在 IndexedDB。
 */
function unsupported(): never {
  throw new Error('App 内没有文件系统（fs/promises 不可用），数据存放在 IndexedDB');
}

export const readFile = unsupported;
export const writeFile = unsupported;
export const mkdir = unsupported;
export const rm = unsupported;
export const rmdir = unsupported;
export const unlink = unsupported;
export const stat = unsupported;
export const lstat = unsupported;
export const readdir = unsupported;
export const access = unsupported;
export const open = unsupported;
export const copyFile = unsupported;
export const rename = unsupported;
export const realpath = unsupported;
export const appendFile = unsupported;

export default {
  readFile,
  writeFile,
  mkdir,
  rm,
  rmdir,
  unlink,
  stat,
  lstat,
  readdir,
  access,
  open,
  copyFile,
  rename,
  realpath,
  appendFile,
};
