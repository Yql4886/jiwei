/**
 * 打进 App 时用的桩模块（由构建期的 alias 替换真实依赖）。
 *
 * 这些模块只在服务端路径上被用到，App 内不需要它们，但 `db.ts` 等文件在模块顶层 import 了它们，
 * 浏览器打包时必须能解析到东西，否则整个 bundle 起不来。
 */

/** 外部 PostgreSQL 驱动：App 内只用内置 PGlite，真被调用就直接报错（不静默降级） */
class UnsupportedPool {
  constructor() {
    throw new Error('App 内不支持外部 PostgreSQL（DATABASE_URL），请使用内置 PGlite');
  }
}

export default { Pool: UnsupportedPool };
