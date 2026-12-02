import type { Db } from '../db.js';
import { checkinsRouter, habitsRouter } from './habits.js';
import { focusRouter } from './focus.js';
import { runsRouter } from './runs.js';
import { statsRouter } from './stats.js';
import { templatesRouter } from './templates.js';
import { dictRouter } from './dict.js';
import { examsRouter } from './exams.js';
import { ieltsRouter } from './ielts.js';
import { backupRouter } from './backup.js';
import { meRouter } from './me.js';
import { healthRouter } from './health.js';

/**
 * 能挂载路由的最小接口：Express 的 `app` 满足它，App 内的 shim 也满足它。
 * 类型上不做 `express.Express` 约束，这样服务端与 App 内两条路径能共用同一份清单。
 */
export interface RouterMount {
  use(path: string, router: unknown): unknown;
}

/**
 * **所有 API 路由的唯一挂载点**。
 *
 * 存在的意义：服务端（Express）与打包后的 App 内（express-shim）必须挂载完全相同的路由，
 * 否则「电脑上能用、手机上少一个接口」这类问题会很难查。清单只写一处。
 */
export function mountApi(mount: RouterMount, db: Db): void {
  mount.use('/api/healthz', healthRouter(db));
  mount.use('/api/me', meRouter(db));
  mount.use('/api/habits', habitsRouter(db));
  mount.use('/api/checkins', checkinsRouter(db));
  mount.use('/api/focus-sessions', focusRouter(db));
  mount.use('/api/runs', runsRouter(db));
  mount.use('/api/stats', statsRouter(db));
  mount.use('/api/templates', templatesRouter(db));
  mount.use('/api/dict', dictRouter(db));
  mount.use('/api/exams', examsRouter(db));
  mount.use('/api/ielts', ieltsRouter(db));
  mount.use('/api/backup', backupRouter(db));
}
