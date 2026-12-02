import 'dotenv/config';

/**
 * 环境变量安全取值：浏览器 / App 内没有 `process`，直接读会在模块求值时抛 ReferenceError。
 * 这段让 config.ts 在 Node 与 WebView 两个环境都能被安全求值（App 内取默认值，随后可由
 * createInAppBackend 覆盖 timezone / dictOnline）。
 */
const env: Record<string, string | undefined> =
  typeof process !== 'undefined' && process.env ? process.env : {};

/** LAN_MODE 为 true/1 时允许同网段访问；其余值（含未设置）一律只绑本机 */
const lanModeRaw = (env.LAN_MODE ?? '').trim().toLowerCase();

/**
 * App 壳（Capacitor）里页面的 origin。
 * 打包形态下页面由 App 壳提供（origin 不是服务端），因此调用 API 属**跨域**，
 * 必须由服务端显式放行，否则 WebView 会把响应整个丢掉。
 */
const APP_SHELL_ORIGINS = [
  'https://localhost', // Capacitor Android（默认 androidScheme: https）
  'capacitor://localhost', // Capacitor iOS
  'ionic://localhost', // 兼容旧模板
  'http://localhost',
];

const appShellRaw = (env.APP_SHELL ?? '').trim().toLowerCase();
const appShell = appShellRaw === 'true' || appShellRaw === '1';
const corsRaw = (env.CORS_ORIGINS ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

export const config = {
  port: Number(env.PORT ?? 3000),
  nodeEnv: env.NODE_ENV ?? 'development',
  timezone: env.TIMEZONE ?? 'Asia/Shanghai',
  /**
   * 访问模式（D-12 决策：本机 + 局域网，可选）
   * - false（默认）：只监听 127.0.0.1，仅本机可访问
   * - true：监听 0.0.0.0，同网段设备可访问 —— **无鉴权，仅限可信网络**
   */
  lanMode: lanModeRaw === 'true' || lanModeRaw === '1',
  /** 配置后使用外部 PostgreSQL，留空则使用内置 PGlite */
  databaseUrl: env.DATABASE_URL ?? '',
  /** 本地数据目录，留空则使用项目内 server/data。App 内必须指向应用沙盒 */
  dataDir: env.DATA_DIR ?? '',
  /** 词典是否允许联网兜底（本地词库查不到时调用 dictionaryapi.dev），默认开启 */
  dictOnline: env.DICT_ONLINE !== 'false',
  /**
   * 允许跨域访问的来源。
   * - 默认空数组：浏览器 / 单端口生产形态不需要 CORS，行为与改造前完全一致
   * - `APP_SHELL=1`：放行 App 壳的标准 origin（打包形态）
   * - `CORS_ORIGINS=a,b`：显式追加
   */
  corsOrigins: appShell ? [...new Set([...APP_SHELL_ORIGINS, ...corsRaw])] : corsRaw,
};
