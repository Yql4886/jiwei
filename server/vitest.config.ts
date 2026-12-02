import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      // 测试始终走内存 PGlite，不受本机 .env 影响
      DATABASE_URL: '',
      // 关闭词典联网兜底，用例不依赖网络
      DICT_ONLINE: 'false',
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    include: ['test/**/*.test.ts'],
    // test/inapp.test.ts 需要把 express/pg/fs 换成 shim 与桩（打包成手机 App 时的环境），
    // 与这里「真实 Express + supertest」的环境不能共存于同一进程：
    // 由 vitest.inapp.config.ts 单独跑，npm test 会依次执行两份配置。
    exclude: ['**/node_modules/**', '**/dist/**', 'test/inapp.test.ts'],
  },
});
