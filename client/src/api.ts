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

/** 默认 15 秒：浏览器自身没有请求超时，不自己掐就会在弱网/服务假死时永久挂起 */
const DEFAULT_TIMEOUT_MS = 15_000;

async function request<T>(
  path: string,
  init: RequestInit = {},
  options: RequestOptions = {}
): Promise<T> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const external = options.signal;
  const forwardAbort = () => controller.abort();
  external?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const res = await fetch(`/api${path}`, {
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
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, {}, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(
      path,
      { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) },
      options
    ),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(
      path,
      { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) },
      options
    ),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(
      path,
      { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) },
      options
    ),
  del: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { method: 'DELETE' }, options),
};
