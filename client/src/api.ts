export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  /** 单次请求超时（毫秒）。跑步轨迹上传这类大请求可单独放宽 */
  timeoutMs?: number;
  /** 外部取消信号：组件卸载或切换时中断请求，避免晚到的响应污染状态 */
  signal?: AbortSignal;
}

/**
 * 传输层：把「调用后端」抽象成一个函数。
 *
 * 现在默认实现走 HTTP（浏览器 / 局域网 / 生产单端口）。
 * 打包成手机 App 时数据要落在手机上（Express 依赖 Node 的 http 模块，无法在 WebView 里跑），
 * 届时只需注入另一份实现（App 内直调 + 浏览器版 PGlite），
 * 下文的 `api` 对象与全部调用点都不用改。
 */
export type ApiTransport = <T>(
  path: string,
  init: RequestInit,
  options: RequestOptions
) => Promise<T>;

/** 默认 15 秒：浏览器自身没有请求超时，不自己掐就会在弱网/服务假死时永久挂起 */
const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * API 基址。
 *
 * - 浏览器 / 单端口生产：默认同源 `/api`（走 vite 代理或 express 静态托管）
 * - 打包形态（App 壳 + 内嵌 Node 服务端）：页面由 App 壳提供（origin 是 `https://localhost`），
 *   服务端在 `http://127.0.0.1:<port>` —— **相对路径会打到 App 壳自己的静态资源上**，
 *   所以必须用 `VITE_API_BASE` 指过去，例如 `VITE_API_BASE=http://127.0.0.1:3000/api`。
 *
 * 顺带说明：`http://127.0.0.1` 属于 potentially trustworthy origin（Secure Contexts 规范），
 * 因此从安全上下文请求它**不算混合内容**，不需要为它上 HTTPS。
 */
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '/api').replace(
  /\/+$/,
  ''
);

export const httpTransport: ApiTransport = async <T>(
  path: string,
  init: RequestInit,
  options: RequestOptions
): Promise<T> => {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const external = options.signal;
  const forwardAbort = () => controller.abort();
  external?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    if (!res.ok) {
      throw new ApiError(res.status, data.error ?? '请求失败，请稍后再试', data.code);
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (external?.aborted) throw new ApiError(0, '请求已取消', 'ABORTED');
    if (controller.signal.aborted) {
      throw new ApiError(
        408,
        `请求超时（${Math.round(timeoutMs / 1000)} 秒），请检查网络后重试`,
        'TIMEOUT'
      );
    }
    throw new ApiError(0, '网络异常，请检查连接后重试', 'NETWORK');
  } finally {
    window.clearTimeout(timer);
    external?.removeEventListener('abort', forwardAbort);
  }
};

export interface Api {
  get: <T>(path: string, options?: RequestOptions) => Promise<T>;
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => Promise<T>;
  del: <T>(path: string, options?: RequestOptions) => Promise<T>;
}

export function createApi(transport: ApiTransport = httpTransport): Api {
  const json = (body: unknown) => (body === undefined ? undefined : JSON.stringify(body));
  return {
    get: <T>(path: string, options?: RequestOptions) => transport<T>(path, {}, options ?? {}),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      transport<T>(path, { method: 'POST', body: json(body) }, options ?? {}),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      transport<T>(path, { method: 'PUT', body: json(body) }, options ?? {}),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      transport<T>(path, { method: 'PATCH', body: json(body) }, options ?? {}),
    del: <T>(path: string, options?: RequestOptions) =>
      transport<T>(path, { method: 'DELETE' }, options ?? {}),
  };
}

/**
 * 最终传输层选择。
 *
 * - **网页 / 生产单端口**（默认）：走 `httpTransport`，同源 `/api`（或 `VITE_API_BASE` 指定的基址）。
 * - **打包成手机 App**（构建时 `VITE_INAPP=true`）：走 `localTransport`，请求直接交给 WebView 里
 *   运行的 Express 兼容层 + PGlite —— 数据落在手机上，不走网络，因此 `VITE_API_BASE` 在 App 形态下无意义。
 *
 * 那份 App 内实现用**动态 import**：Web 构建里 `IN_APP` 是字面量 false，
 * Rollup 会把整个分支去掉，网页版产物不会背上 PGlite 那十几 MB。
 */
const IN_APP = import.meta.env.VITE_INAPP === 'true';

let localTransportPromise: Promise<ApiTransport> | null = null;

function pickTransport(): Promise<ApiTransport> {
  if (!IN_APP) return Promise.resolve(httpTransport);
  localTransportPromise ??= import('./inapp/localTransport').then((mod) => mod.localTransport);
  return localTransportPromise;
}

const runtimeTransport: ApiTransport = async <T>(
  path: string,
  init: RequestInit,
  options: RequestOptions
): Promise<T> => {
  const transport = await pickTransport();
  return transport<T>(path, init, options);
};

export const api: Api = createApi(runtimeTransport);
