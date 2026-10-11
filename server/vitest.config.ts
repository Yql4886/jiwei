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
  },
});
