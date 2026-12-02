/**
 * 极小的 Express 兼容层（浏览器/App 内用）。
 *
 * 为什么需要它：App 里没有 Node，Express 依赖 `http`/`stream`/`net`，**不能在 WebView 里跑**。
 * 但我们的 47 条路由只用到 Express 很小的一部分：
 *   router.get/post/put/patch/delete(path, handler)、router.use(handler)、
 *   req.user / req.body / req.query / req.params、res.json(x)、res.status(n).json(x)、res.setHeader
 * 所以这里实现一个行为等价的子集，让 handlers **一行都不用改**。
 *
 * 边界（有意为之，不假装完整）：
 * - 不支持模板/静态资源/`res.sendFile`（这些只出现在 app.ts，不进 App）。
 * - query 重复键取最后一个值（我们的 handlers 都按标量使用）。
 * - 错误统一交给真正的 errorHandler（server/src/middleware.ts），保证文案与状态码一致。
 */

export interface ShimRequest {
  method: string;
  /** 相对挂载点的路径，例如 '/habits/12' */
  path: string;
  /** 完整路径（含 /api 前缀） */
  originalUrl: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  headers: Record<string, string>;
  user?: unknown;
}

export interface ShimResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  /**
   * 响应写出时的回调（派发层用）。
   * 必要性：`asyncHandler` 的包装函数**不返回内部 promise**（`fn(...).catch(next)`），
   * 所以 handler 异步写完响应时，派发层拿不到任何信号 —— Express 靠 `res.headersSent` 收尾，
   * 这里用这个回调等价地收尾，否则整个请求会挂住。
   */
  onRespond?: () => void;
  status(code: number): ShimResponse;
  json(payload: unknown): ShimResponse;
  setHeader(name: string, value: string): ShimResponse;
  type(_value: string): ShimResponse;
  send(payload: unknown): ShimResponse;
}

export type ShimHandler = (
  req: ShimRequest,
  res: ShimResponse,
  next: (err?: unknown) => void
) => unknown;

interface Layer {
  method?: string;
  /** undefined 表示「该 router 的所有请求」（中间件） */
  path?: string;
  handler: ShimHandler;
}

export interface RouterLike {
  readonly stack: Layer[];
  use(pathOrHandler: string | ShimHandler, maybeHandler?: unknown): RouterLike;
  get(path: string, handler: ShimHandler): RouterLike;
  post(path: string, handler: ShimHandler): RouterLike;
  put(path: string, handler: ShimHandler): RouterLike;
  patch(path: string, handler: ShimHandler): RouterLike;
  delete(path: string, handler: ShimHandler): RouterLike;
}

export function createRouter(): RouterLike {
  const stack: Layer[] = [];
  const add = (method: string, path: string, handler: ShimHandler) => {
    stack.push({ method, path, handler });
    return router;
  };
  const router: RouterLike = {
    stack,
    use(pathOrHandler, maybeHandler) {
      if (typeof pathOrHandler === 'string') {
        stack.push({ path: pathOrHandler, handler: toHandler(maybeHandler) });
      } else {
        stack.push({ handler: pathOrHandler });
      }
      return router;
    },
    get: (path, handler) => add('GET', path, handler),
    post: (path, handler) => add('POST', path, handler),
    put: (path, handler) => add('PUT', path, handler),
    patch: (path, handler) => add('PATCH', path, handler),
    delete: (path, handler) => add('DELETE', path, handler),
  };
  return router;
}

/** 把「嵌套 router」也当成 handler 用（当前代码未用到，保留以免将来直接炸） */
function toHandler(value: unknown): ShimHandler {
  if (typeof value === 'function') return value as ShimHandler;
  const nested = value as RouterLike | undefined;
  return (req, res, next) => {
    if (nested && Array.isArray(nested.stack)) {
      runStack(nested.stack, req, res, next, req.path);
      return;
    }
    next();
  };
}

/**
 * 把 Express 风格的中间件（例如 `withUser(user)`）适配成 shim 的 handler。
 * 这些中间件在运行时只碰 req/res/next 三个对象，因此行为等价；
 * 类型上必须显式转换（Express 的 Request 有 90+ 个方法，我们只实现用到的那几个）。
 */
export function adaptMiddleware(middleware: unknown): ShimHandler {
  return middleware as ShimHandler;
}

/** 按 Express 语义匹配路径：支持 `:param`；返回参数表，不匹配返回 null */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const expected = patternParts[i];
    const actual = pathParts[i];
    if (expected.startsWith(':')) {
      params[expected.slice(1)] = decodeURIComponent(actual);
    } else if (expected !== actual) {
      return null;
    }
  }
  return params;
}

function runStack(
  stack: Layer[],
  req: ShimRequest,
  res: ShimResponse,
  done: (err?: unknown) => void,
  path: string
): void {
  let index = 0;
  const step = (err?: unknown): void => {
    if (err) {
      done(err);
      return;
    }
    if (res.body !== undefined) {
      done();
      return;
    }
    const layer = stack[index++];
    if (!layer) {
      done();
      return;
    }
    if (layer.method && layer.method !== req.method) {
      step();
      return;
    }
    if (layer.path !== undefined) {
      const matched = matchPath(layer.path, path);
      if (!matched) {
        step();
        return;
      }
      req.params = { ...req.params, ...matched };
    }
    try {
      const result = layer.handler(req, res, step);
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        (result as Promise<unknown>).catch(step);
      }
    } catch (error) {
      step(error);
    }
  };
  step();
}

export function parseQuery(url: string): { path: string; query: Record<string, string> } {
  const [rawPath, rawQuery = ''] = url.split('?');
  const query: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(rawQuery)) {
    query[key] = value;
  }
  return { path: rawPath || '/', query };
}

/**
 * 与 Express 同名的导出：路由文件写的是 `import { Router } from 'express'`。
 * 打包时 `express` 被 alias 到本模块，于是同一份 handlers 直接产出 shim 的 router。
 */
export const Router = createRouter;

export default { Router: createRouter, json: () => (_req: unknown, _res: unknown, next: () => void) => next() };

export interface InAppApp {
  mounted: Map<string, RouterLike>;
  use(path: string, handler: unknown): void;
}

export function createInAppApp(): InAppApp {
  const mounted = new Map<string, RouterLike>();
  return {
    mounted,
    use(path: string, handler: unknown) {
      const incoming = handler as RouterLike | undefined;
      if (!incoming || !Array.isArray(incoming.stack)) return;
      const existing = mounted.get(path);
      if (existing) existing.stack.push(...incoming.stack);
      else mounted.set(path, incoming);
    },
  };
}

export interface DispatchResult {
  status: number;
  body: unknown;
}

export async function dispatch(
  app: InAppApp,
  options: {
    method: string;
    url: string;
    body?: unknown;
    headers?: Record<string, string>;
    /** 与 server/src/middleware.ts 的 errorHandler 同签名 */
    handleError: (err: unknown, req: unknown, res: ShimResponse) => void;
  }
): Promise<DispatchResult> {
  const method = options.method.toUpperCase();
  const { path, query } = parseQuery(options.url);

  // Express 的语义是「按注册顺序执行所有前缀匹配的层」，而不是只挑最长前缀：
  // 挂在 /api 上的 withUser 中间件必须先跑，再跑 /api/habits 这类具体路由。
  const mounts = [...app.mounted.entries()].filter(
    ([prefix]) => path === prefix || path.startsWith(`${prefix}/`)
  );
  if (mounts.length === 0) return { status: 404, body: { error: '接口不存在' } };

  const res: ShimResponse = {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      this.onRespond?.();
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    type() {
      return this;
    },
    send(payload) {
      this.body = payload;
      this.onRespond?.();
      return this;
    },
  };

  const req: ShimRequest = {
    method,
    path,
    originalUrl: path,
    params: {},
    query,
    body: options.body,
    headers: options.headers ?? {},
  };

  for (const [prefix, router] of mounts) {
    if (res.body !== undefined) break;
    const restPath = path.slice(prefix.length) || '/';
    req.path = restPath;
    await new Promise<void>((resolve) => {
      // 本 mount 的两种结束方式：栈走完（done，且未必有响应 → 继续下一个 mount）
      // 或响应已写出（onRespond → 立即收尾，见 ShimResponse.onRespond 的说明）
      res.onRespond = resolve;
      runStack(router.stack, req, res, (err) => {
        if (err) options.handleError(err, req, res);
        resolve();
      }, restPath);
    });
  }

  // 没有任何一层写出响应 = 该前缀下没有匹配的路由
  if (res.body === undefined) return { status: 404, body: { error: '接口不存在' } };
  return { status: res.statusCode, body: res.body };
}
