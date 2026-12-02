import type { Db } from './db.js';

export interface UserRecord {
  id: string;
  username: string;
  theme_mode: string;
  accent: string;
}

const DEFAULT_USERNAME = '本机用户';

/** 主题色预设白名单：与 theme.css 里的 [data-accent] 一一对应 */
export const ACCENTS = ['teal', 'amber', 'indigo'] as const;
export type Accent = (typeof ACCENTS)[number];

/**
 * 单机版没有登录流程，全库只有一个用户。
 *
 * 解析顺序：
 * 1. 已有用户 → 沿用最早创建的那一个（保证历史打卡 / 专注记录不丢）；
 * 2. 全新数据库 → 自动创建一个默认用户。
 *
 * 并发调用也安全：username 有唯一约束，冲突时回退到查询。
 */
export async function resolveLocalUser(db: Db): Promise<UserRecord> {
  const existing = await db.query<UserRecord>(
    `SELECT id, username, theme_mode, accent FROM users ORDER BY id ASC LIMIT 1`
  );
  if (existing.rows[0]) return existing.rows[0];

  const created = await db.query<UserRecord>(
    `INSERT INTO users (username) VALUES ($1)
     ON CONFLICT (username) DO NOTHING
     RETURNING id, username, theme_mode, accent`,
    [DEFAULT_USERNAME]
  );
  if (created.rows[0]) return created.rows[0];

  const fallback = await db.query<UserRecord>(
    `SELECT id, username, theme_mode, accent FROM users WHERE username = $1`,
    [DEFAULT_USERNAME]
  );
  return fallback.rows[0];
}

export function publicProfile(user: UserRecord) {
  return {
    id: Number(user.id),
    username: user.username,
    themeMode: user.theme_mode,
    accent: user.accent ?? 'teal',
  };
}
