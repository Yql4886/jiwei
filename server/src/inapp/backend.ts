import { createPgliteDb, type Db } from '../db.js';
import { resolveLocalUser, type UserRecord } from '../user.js';
import { errorHandler, withUser } from '../middleware.js';
import { config } from '../config.js';
import { mountApi } from '../routes/index.js';
import { createInAppApp, adaptMiddleware, createRouter, dispatch, type DispatchResult } from './express-shim.js';

/**
 * App 内后端：把「Express + PGlite」那套逻辑原样搬到 WebView 里跑。
 *
 * - 数据库：浏览器版 PGlite，`idb://jiwei` 落在 IndexedDB（离线可用；不传则内存库，测试用）
 * - 路由：与电脑端共用 server/src/routes 下同一份 handlers（经 express-shim 派发）
 * - 错误：复用真正的 errorHandler，保证 App 内与服务端状态码/文案一致
 *
 * 与 HTTP 形态的**已知差异**（有意接受，写在这里避免以后被当成 bug 查）：
 * - 没有 body 大小闸门（`express.json` 的 256KB/6MB 是 HTTP 层的事）；导入接口的上限只剩 zod 的 4MB 校验。
 * - 没有 CORS（同源直调，不存在跨域）。
 * - 没有静态资源与 SPA fallback（那是 Capacitor 的 WebView 负责的）。
 */
export interface InAppBackend {
  db: Db;
  user: UserRecord;
  /** 发一个请求；url 形如 '/api/habits/12?limit=5' */
  request(method: string, url: string, body?: unknown): Promise<DispatchResult>;
  close(): Promise<void>;
}

export interface InAppBackendOptions {
  /** PGlite 数据目录；浏览器里用 'idb://jiwei'，不传 = 内存库 */
  dataDir?: string;
  /** 覆盖服务端配置（时区 / 词典联网兜底） */
  timezone?: string;
  dictOnline?: boolean;
}

export async function createInAppBackend(options: InAppBackendOptions = {}): Promise<InAppBackend> {
  // config 是可变对象，这里把 App 侧的覆盖值写进去（date.ts / dict.ts 都是在调用时读它）
  if (options.timezone) config.timezone = options.timezone;
  if (typeof options.dictOnline === 'boolean') config.dictOnline = options.dictOnline;

  const db = await createPgliteDb(options.dataDir);
  const user = await resolveLocalUser(db);

  const app = createInAppApp();
  // 单机唯一本机用户：等价于服务端的 app.use(withUser(user))，用一层 router 承载中间件形态
  const identity = createRouter();
  identity.use(adaptMiddleware(withUser(user)));
  app.use('/api', identity);
  mountApi(app, db);

  return {
    db,
    user,
    async request(method, url, body) {
      // 客户端的 transport 传进来的是 JSON 字符串（与 fetch 一致），这里按 express.json 的语义解析
      let payload = body;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return { status: 400, body: { error: '请求体不是合法 JSON' } };
        }
      }
      return dispatch(app, {
        method,
        url,
        body: payload,
        handleError: (err, req, res) => {
          errorHandler(err, req as never, res as never, (() => undefined) as never);
        },
      });
    },
    close: () => db.close(),
  };
}
