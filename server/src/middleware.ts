import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { UserRecord } from './user.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserRecord;
    }
  }
}

/**
 * 单机版：所有请求都归属同一个本机用户。
 * 用户对象在启动时解析一次并由闭包持有，省掉原来的「每个请求查一次 users」。
 */
export function withUser(user: UserRecord) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.user = user;
    next();
  };
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

/**
 * 跨域放行（只给白名单来源）。
 *
 * 为什么打包形态必须有它：App 壳里页面的 origin 是 `https://localhost`（Android）
 * 或 `capacitor://localhost`（iOS），而服务端在 `http://127.0.0.1:<port>`——
 * 两者不同源，没有这几个响应头，WebView 会直接丢弃响应。
 *
 * 默认不挂载（`corsOrigins` 为空），所以浏览器与单端口生产形态的行为一字不变。
 */
export function cors(origins: string[]) {
  const allowed = new Set(origins);
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    const permitted = Boolean(origin) && allowed.has(origin as string);

    if (permitted) {
      res.setHeader('Access-Control-Allow-Origin', origin as string);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
    }

    // 真预检（带 Access-Control-Request-Method）直接结束；其余 OPTIONS 交给下游
    if (req.method === 'OPTIONS' && req.headers['access-control-request-method']) {
      res.status(204).end();
      return;
    }

    next();
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues[0]?.message ?? '参数不正确' });
    return;
  }

  const status = (err as { status?: number }).status ?? 500;
  const type = (err as { type?: string }).type;

  // body-parser 的「请求体过大」要给可读文案，而不是裸的 413
  if (status === 413 || type === 'entity.too.large') {
    res.status(413).json({
      error: '请求体过大：单次提交的内容超过上限，请拆分后再试',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if (status >= 500) {
    // 内部错误只写服务端日志，不回传 message（避免泄露表结构/路径/堆栈）
    console.error(err);
    res.status(status).json({ error: '服务器内部错误，请稍后重试', code: 'INTERNAL' });
    return;
  }

  const message = err instanceof Error ? err.message : '请求失败，请稍后再试';
  res.status(status).json({ error: message });
}
