import { ApiError } from '../api';

/**
 * 把一次失败的请求翻译成「原因 + 下一步」。
 *
 * 方案 §5.2 的要求：失败必须区分**断网**与**服务异常**（以及超时、校验），
 * 而不是笼统地来一句「操作失败，请稍后再试」——用户据此无法判断该干什么。
 *
 * @param action 动作名词，例如「删除」「导入」「移除」
 */
export function describeFailure(error: unknown, action: string): string {
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  if (error instanceof ApiError) {
    if (error.code === 'TIMEOUT' || error.status === 408) {
      return `${action}超时：服务器没在规定时间内响应，请重试。`;
    }
    if (error.code === 'NETWORK' || error.status === 0) {
      return offline ? `${action}失败：没有网络。` : `${action}失败：网络异常，请检查连接后重试。`;
    }
    if (error.status >= 500) {
      return `${action}失败：服务器内部错误，请稍后重试。`;
    }
    if (error.status >= 400) {
      return `${action}失败：${error.message}`;
    }
  }
  return offline ? `${action}失败：没有网络。` : `${action}失败：服务器没有响应，请重试。`;
}
