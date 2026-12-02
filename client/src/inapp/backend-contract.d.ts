/**
 * `@inapp-backend` 的类型契约（手写声明）。
 *
 * 为什么用手写声明而不是直接 import 服务端源码：
 * client 的 tsconfig 只加载 DOM + vite/client 类型，没有 @types/node。如果客户端直接 import
 * `server/src/inapp/backend.ts`，tsc 会顺着 import 链把**整套服务端源码**纳入客户端的类型检查
 * （那里面用到 process / fs / node:url），立刻报一堆与环境不符的错误。
 *
 * 这里只声明客户端真正用到的那一个函数；运行时由 vite.config.ts 的 alias 指向真实实现，
 * 真实行为由 server/test/inapp.test.ts（10 个用例）保证。
 */
declare module '@inapp-backend' {
  export interface InAppDispatchResult {
    status: number;
    body: unknown;
  }

  export interface InAppBackend {
    /** url 形如 '/api/habits/12?limit=5' */
    request(method: string, url: string, body?: unknown): Promise<InAppDispatchResult>;
    close(): Promise<void>;
  }

  export interface InAppBackendOptions {
    /** PGlite 数据目录；浏览器里用 'idb://jiwei' 落 IndexedDB，不传 = 内存库 */
    dataDir?: string;
    timezone?: string;
    dictOnline?: boolean;
  }

  export function createInAppBackend(options?: InAppBackendOptions): Promise<InAppBackend>;
}
