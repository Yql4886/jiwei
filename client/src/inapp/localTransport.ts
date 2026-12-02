import { createInAppBackend, type InAppBackend } from '@inapp-backend';
import { ApiError, type ApiTransport, type RequestOptions } from '../api';

/**
 * App 内传输层：**不走 HTTP**，把请求直接交给 WebView 里运行的 Express 兼容层 + PGlite。
 *
 * 这使得「打包成手机软件」后：
 * - 数据落在手机上（PGlite → IndexedDB），断网也能用，出门跑步不依赖电脑；
 * - 不再需要服务端进程、端口、CORS。
 *
 * 只在 VITE_INAPP=true 的构建里被动态 import（见 api.ts），Web 构建不会把它打进首包。
 */
let backendPromise: Promise<InAppBackend> | null = null;

function getBackend(): Promise<InAppBackend> {
  backendPromise ??= createInAppBackend({
    // 持久化到 IndexedDB：这是「离线自用」的关键一步
    dataDir: 'idb://jiwei',
    timezone: 'Asia/Shanghai',
    // 查不到本地词库时允许联网兜底；真离线时会落到 source=none，不报错
    dictOnline: true,
  });
  return backendPromise;
}

export const localTransport: ApiTransport = async <T>(
  path: string,
  init: RequestInit,
  _options: RequestOptions
): Promise<T> => {
  const backend = await getBackend();
  const method = (init.method ?? 'GET').toUpperCase();
  const { status, body } = await backend.request(method, `/api${path}`, init.body ?? undefined);

  if (status >= 400) {
    const payload = (body ?? {}) as { error?: string; code?: string };
    throw new ApiError(status, payload.error ?? '请求失败，请稍后再试', payload.code);
  }
  return body as T;
};
