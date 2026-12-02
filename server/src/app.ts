import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import fs from 'node:fs';
import type { Db } from './db.js';
import type { UserRecord } from './user.js';
import { config } from './config.js';
import { cors, errorHandler, withUser } from './middleware.js';
import { mountApi } from './routes/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(currentDir, '../../client/dist');
const assetsDir = `${path.sep}assets${path.sep}`;

export interface AppOptions {
  /** 允许跨域的来源；不传则取 config.corsOrigins（默认空，等于不挂 CORS） */
  corsOrigins?: string[];
}

export function createApp(db: Db, user: UserRecord, options: AppOptions = {}) {
  const app = express();
  app.set('trust proxy', true);

  /* 打包形态（App 壳 + 内嵌 Node 服务端）下页面与服务端不同源，必须先放行跨域。
     默认 corsOrigins 为空 → 不挂这个中间件 → 浏览器/单端口行为与改造前一致。 */
  const corsOrigins = options.corsOrigins ?? config.corsOrigins;
  if (corsOrigins.length > 0) {
    app.use(cors(corsOrigins));
  }

  // 词表导入单次可达 4MB（dict 导入 schema）：只给这一条路由放宽 body 上限，
  // 其余接口保持 256kb，避免把 DoS 面一起放大。body-parser 解析过一次后不会再解析。
  app.use('/api/dict/import', express.json({ limit: '6mb' }));
  /* 备份恢复要带轨迹点，整份 JSON 可能几十 MB；只给这一条路由放宽。 */
  app.use('/api/backup', express.json({ limit: '32mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use(withUser(user));

  // 路由清单只有一处（server/src/routes/index.ts）：服务端与 App 内 shim 共用，避免两边漂移
  mountApi(app, db);

  if (fs.existsSync(clientDist)) {
    app.use(
      express.static(clientDist, {
        index: false,
        setHeaders(res, filePath) {
          // 带 hash 的资源可以永久缓存，入口 HTML 必须每次校验
          if (filePath.includes(assetsDir)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      // 未匹配的接口路径要返回 404，不能被前端入口页吞掉
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.type('text/plain').send('积微 API 已启动。开发模式请运行 npm run dev:client 访问前端。');
    });
  }

  app.use(errorHandler);
  return app;
}
