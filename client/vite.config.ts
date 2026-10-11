import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// dev server 默认只听本机；LAN_MODE=true/1 时才对外暴露（与 server 端同一开关）。
// vite.config.ts 运行在 Node 里，但 client 的 tsconfig 只加载 vite/client 类型（没有 @types/node），
// 为了不新增依赖，这里用 globalThis 窄化读取，避免 tsc --noEmit 报找不到 process。
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const lanModeRaw = String(env?.LAN_MODE ?? '').trim().toLowerCase();
const lanMode = lanModeRaw === 'true' || lanModeRaw === '1';

export default defineConfig({
  plugins: [react()],
  server: {
    host: lanMode ? true : 'localhost',
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
    watch: {
      // 编辑器/工具做原子写入时会先在同目录建临时文件，
      // Vite 的 watcher 去 watch 这些临时文件会抛 EBUSY 并让 dev server 整个退出
      ignored: ['**/.*tmpdir/**', '**/*.tmp', '**/*.tmpdir/**'],
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        // 框架与图标单独分包，页面改动不会让它们失效
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
