import 'dotenv/config';

/** LAN_MODE 为 true/1 时允许同网段访问；其余值（含未设置）一律只绑本机 */
const lanModeRaw = (process.env.LAN_MODE ?? '').trim().toLowerCase();

export const config = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  timezone: process.env.TIMEZONE ?? 'Asia/Shanghai',
  /**
   * 访问模式（D-12 决策：本机 + 局域网，可选）
   * - false（默认）：只监听 127.0.0.1，仅本机可访问
   * - true：监听 0.0.0.0，同网段设备可访问 —— **无鉴权，仅限可信网络**
   */
  lanMode: lanModeRaw === 'true' || lanModeRaw === '1',
  /** 配置后使用外部 PostgreSQL，留空则使用内置 PGlite */
  databaseUrl: process.env.DATABASE_URL ?? '',
  /** 本地数据目录，留空则使用项目内 server/data */
  dataDir: process.env.DATA_DIR ?? '',
  /** 词典是否允许联网兜底（本地词库查不到时调用 dictionaryapi.dev），默认开启 */
  dictOnline: process.env.DICT_ONLINE !== 'false',
};
