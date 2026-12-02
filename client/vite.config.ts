import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// dev server 默认只听本机；LAN_MODE=true/1 时才对外暴露（与 server 端同一开关）。
// vite.config.ts 运行在 Node 里，但 client 的 tsconfig 只加载 vite/client 类型（没有 @types/node），
// 为了不新增依赖，这里用 globalThis 窄化读取，避免 tsc --noEmit 报找不到 process。
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const lanModeRaw = String(env?.LAN_MODE ?? '').trim().toLowerCase();
const lanMode = lanModeRaw === 'true' || lanModeRaw === '1';
/** 打包成手机 App 的构建（数据层在 App 内，见 src/inapp/localTransport.ts） */
const inApp = String(env?.VITE_INAPP ?? '').trim().toLowerCase() === 'true';

/** file:// URL → 可供 Vite 使用的路径（Windows 上要去掉盘符前的多余斜杠） */
function modulePath(relative: string): string {
  const path = decodeURIComponent(new URL(relative, import.meta.url).pathname);
  return path.replace(/^\/([A-Za-z]:)/, '$1');
}

/**
 * 服务端源码用的是 NodeNext 写法（`import './db.js'` 实际指向 `db.ts`）。
 * Vite/Rollup 默认不会把 `.js` 解析到 `.ts`，打进 App 时整棵依赖树都会解析失败 —— 这里补上。
 */
function resolveTsFromJs(): Plugin {
  return {
    name: 'jiwei:resolve-ts-from-js',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!importer || !source.startsWith('.') || !source.endsWith('.js')) return null;
      const dir = importer.slice(0, importer.lastIndexOf('/'));
      const resolved = await this.resolve(
        `${dir}/${source.replace(/\.js$/, '.ts')}`,
        importer,
        { skipSelf: true }
      );
      return resolved ?? null;
    },
  };
}

/**
 * 模块替换分两类：
 *
 * 1) `@inapp-backend` **两种构建都必须有**：localTransport.ts 里是静态 import，Rollup 必须能解析到它。
 *    - App 构建 → 真实后端（WebView 内跑 express-shim + PGlite）
 *    - 网页构建 → 占位实现（几百字节；网页版走 httpTransport，永不触发）
 *    这样网页产物里既没有 PGlite wasm，也没有任何服务端源码。
 *
 * 2) Node 内置模块的桩**只在 App 构建挂**：网页构建根本不会 import 服务端源码，挂了反而可能误伤依赖。
 *    与 server/vitest.inapp.config.ts 的 alias 保持一致 —— 那边先用 10 个用例证明了这套替换够用。
 */
const aliases: Array<{ find: RegExp; replacement: string }> = [
  {
    find: /^@inapp-backend$/,
    replacement: inApp
      ? modulePath('../server/src/inapp/backend.ts')
      : modulePath('./src/inapp/backend-web-stub.ts'),
  },
  ...(inApp
    ? [
        // Express 依赖 http/stream/net，WebView 里跑不了 → 行为等价的子集
        { find: /^express$/, replacement: modulePath('../server/src/inapp/express-shim.ts') },
        // 以下都只在服务端路径上被用到，App 内不需要
        { find: /^pg$/, replacement: modulePath('../server/src/inapp/stubs/pg.ts') },
        { find: /^fs$/, replacement: modulePath('../server/src/inapp/stubs/fs.ts') },
        { find: /^(node:)?fs\/promises$/, replacement: modulePath('../server/src/inapp/stubs/fs-promises.ts') },
        // PGlite 的 nodefs.js 会 import path 的 resolve/join：不给实现就变成 undefined 隐患
        { find: /^(node:)?path$/, replacement: modulePath('../server/src/inapp/stubs/node-path.ts') },
        { find: /^node:url$/, replacement: modulePath('../server/src/inapp/stubs/node-url.ts') },
        {
          find: /^dotenv\/config$/,
          replacement: modulePath('../server/src/inapp/stubs/dotenv-config.ts'),
        },
      ]
    : []),
];

export default defineConfig({
  // resolveTsFromJs 只在 App 构建时挂：普通网页代码用的是无扩展名 import，用不到它
  plugins: [react(), ...(inApp ? [resolveTsFromJs()] : [])],
  resolve: {
    alias: aliases,
  },
  optimizeDeps: {
    // PGlite 自带 wasm/worker，交给我们自己处理（预打包会打乱它的资源引用）
    exclude: inApp ? ['@electric-sql/pglite'] : [],
  },
  server: {
    host: lanMode ? true : 'localhost',
    port: 5173,
    fs: {
      // App 构建会 import 仓库里 server/src 下的源码（在 client 根之外）
      allow: ['..'],
    },
    proxy: {
      '/api': 'http://localhost:3000',
    },
    watch: {
      // 编辑器/工具做原子写入时会先在同目录建临时文件，
      // Vite 的 watcher 去 watch 这些临时文件会抛 EBUSY 并让 dev server 整个退出
      ignored: [
        '**/.*tmpdir/**',
        '**/*.tmp',
        '**/*.tmpdir/**',
        // Capacitor 的 Android 工程就在 client/ 下：Gradle 每次构建都会往
        // android/app/build/** 与 android/build/** 写成千上万个文件，
        // 而 `cap sync` 还会把 dist 拷进 android/app/src/main/assets/public/**。
        // 不排除的话每编一次 APK，dev server 就整页 reload 好几次（已实测到）。
        '**/android/**',
        // 构建产物同理：改 dist 不该触发 dev server 重载
        '**/dist/**',
      ],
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
