import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * App 内后端测试配置：**与打包成手机 App 时完全相同的模块替换**。
 *
 * 意义在于：这组用例不只验证业务逻辑，还验证了「打包时那套 alias 是否够用」——
 * 如果将来某个服务端文件又 import 了新的 Node 内置模块，这里会先炸，而不是等装上手机才发现。
 */
const shim = fileURLToPath(new URL('./src/inapp/express-shim.ts', import.meta.url));
const stub = (name: string) => fileURLToPath(new URL(`./src/inapp/stubs/${name}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Express 依赖 http/stream/net，WebView 里跑不了 → 换成行为等价的子集
      express: shim,
      // 以下都只在服务端路径上被用到，App 内不需要
      pg: stub('pg.ts'),
      fs: stub('fs.ts'),
      'node:url': stub('node-url.ts'),
      path: stub('node-path.ts'),
      'node:path': stub('node-path.ts'),
      'dotenv/config': stub('dotenv-config.ts'),
    },
  },
  test: {
    environment: 'node',
    env: {
      // 与 vitest.config.ts 保持一致：内存 PGlite、不联网
      DATABASE_URL: '',
      DICT_ONLINE: 'false',
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    include: ['test/inapp.test.ts'],
  },
});
