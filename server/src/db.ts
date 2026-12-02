import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { config } from './config.js';
import fs from 'fs';
import { fileURLToPath } from 'node:url';

/** 默认数据目录：项目内 server/data（src 与 dist 两种运行方式都指向同一处） */
const defaultDataDir = fileURLToPath(new URL('../data', import.meta.url));

export interface DbRow {
  [key: string]: unknown;
}

export interface Db {
  query<T = DbRow>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
  transaction<T>(fn: (query: Db['query']) => Promise<T>): Promise<T>;
  close(): Promise<void>;
  isEmbedded: boolean;
}

class PgDb implements Db {
  private pool: pg.Pool;
  isEmbedded = false;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, max: 10 });
  }

  async query<T = DbRow>(text: string, params: unknown[] = []) {
    const result = await this.pool.query(text, params as string[]);
    return { rows: result.rows as T[] };
  }

  async transaction<T>(fn: (query: Db['query']) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const q: Db['query'] = async <R = DbRow>(text: string, params: unknown[] = []) => {
        const result = await client.query(text, params as string[]);
        return { rows: result.rows as R[] };
      };
      const value = await fn(q);
      await client.query('COMMIT');
      return value;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async close() {
    await this.pool.end();
  }
}

class PGliteDb implements Db {
  private db: PGlite;
  isEmbedded = true;

  constructor(db: PGlite) {
    this.db = db;
  }

  async query<T = DbRow>(text: string, params: unknown[] = []) {
    const result = await this.db.query(text, params);
    return { rows: result.rows as T[] };
  }

  async transaction<T>(fn: (query: Db['query']) => Promise<T>): Promise<T> {
    await this.db.exec('BEGIN');
    try {
      const value = await fn(this.query.bind(this));
      await this.db.exec('COMMIT');
      return value;
    } catch (err) {
      await this.db.exec('ROLLBACK');
      throw err;
    }
  }

  async close() {
    await this.db.close();
  }
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  theme_mode TEXT NOT NULL DEFAULT 'auto',
  accent TEXT NOT NULL DEFAULT 'teal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS habits (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '🌱',
  frequency_type TEXT NOT NULL DEFAULT 'daily' CHECK (frequency_type IN ('daily', 'weekly', 'weekdays')),
  weekly_target INTEGER NOT NULL DEFAULT 1,
  weekdays TEXT NOT NULL DEFAULT '[]',
  reminder_time TEXT,
  reminder_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_habits_user ON habits(user_id);

CREATE TABLE IF NOT EXISTS checkins (
  id BIGSERIAL PRIMARY KEY,
  habit_id BIGINT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'focus', 'run', 'exam')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(habit_id, date)
);
CREATE INDEX IF NOT EXISTS idx_checkins_user_date ON checkins(user_id, date);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  habit_id BIGINT REFERENCES habits(id) ON DELETE SET NULL,
  planned_minutes INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_focus_user_ended ON focus_sessions(user_id, ended_at);

CREATE TABLE IF NOT EXISTS templates (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL,
  frequency_type TEXT NOT NULL,
  weekly_target INTEGER NOT NULL DEFAULT 1,
  weekdays TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT ''
);
`;

const TEMPLATE_SQL = `
INSERT INTO templates (name, icon, frequency_type, weekly_target, weekdays, description)
VALUES
  ('喝水 8 杯', '💧', 'daily', 1, '[]', '每天 8 杯水，保持身体水分充足'),
  ('阅读 20 分钟', '📖', 'daily', 1, '[]', '每天读 20 分钟，细水长流'),
  ('运动 30 分钟', '🏃', 'weekly', 3, '[]', '每周至少运动 3 次'),
  ('冥想 10 分钟', '🧘', 'daily', 1, '[]', '每天留 10 分钟给自己'),
  ('写日记', '✍️', 'daily', 1, '[]', '记录今天的小事'),
  ('学英语 20 分钟', '🗣️', 'weekly', 5, '[]', '每周学英语 5 次'),
  ('早睡', '🌙', 'weekdays', 1, '[0,1,2,3,4,5,6]', '每天 23:00 前睡'),
  ('少玩手机 1 小时', '📵', 'daily', 1, '[]', '每天远离手机 1 小时')
ON CONFLICT (name) DO NOTHING;
`;

/** 登录功能移除后，老库里的鉴权表与列一并清掉 */
const DROP_AUTH_SQL = `
DROP TABLE IF EXISTS email_tokens;
DROP TABLE IF EXISTS login_attempts;
ALTER TABLE users DROP COLUMN IF EXISTS password_hash;
ALTER TABLE users DROP COLUMN IF EXISTS email;
ALTER TABLE users DROP COLUMN IF EXISTS email_verified_at;
ALTER TABLE users DROP COLUMN IF EXISTS auth_version;
`;

/** 跑步：一次跑步记录 + 轨迹点 + 每公里分段 */
const RUN_SQL = `
CREATE TABLE IF NOT EXISTS runs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  habit_id BIGINT REFERENCES habits(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'outdoor' CHECK (kind IN ('outdoor', 'indoor')),
  plan_id TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_seconds INTEGER NOT NULL,
  distance_meters DOUBLE PRECISION NOT NULL DEFAULT 0,
  calories INTEGER NOT NULL DEFAULT 0,
  avg_pace_seconds INTEGER,
  best_pace_seconds INTEGER,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_runs_user_started ON runs(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS run_points (
  id BIGSERIAL PRIMARY KEY,
  run_id BIGINT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lon DOUBLE PRECISION NOT NULL,
  t TIMESTAMPTZ NOT NULL,
  altitude DOUBLE PRECISION,
  accuracy DOUBLE PRECISION
);
CREATE INDEX IF NOT EXISTS idx_run_points_run ON run_points(run_id, seq);

CREATE TABLE IF NOT EXISTS run_splits (
  id BIGSERIAL PRIMARY KEY,
  run_id BIGINT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  distance_meters INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_run_splits_run ON run_splits(run_id, seq);

ALTER TABLE checkins DROP CONSTRAINT IF EXISTS checkins_source_check;
ALTER TABLE checkins ADD CONSTRAINT checkins_source_check
  CHECK (source IN ('manual', 'focus', 'run'));
`;

/** 英语模块：词库、查询历史、生词本、模考记录 */
const ENGLISH_SQL = `
CREATE TABLE IF NOT EXISTS words (
  id BIGSERIAL PRIMARY KEY,
  term TEXT NOT NULL UNIQUE,
  phonetic TEXT NOT NULL DEFAULT '',
  pos TEXT NOT NULL DEFAULT '',
  meaning_cn TEXT NOT NULL DEFAULT '',
  meaning_en TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  example_cn TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'seed' CHECK (source IN ('seed', 'import', 'api')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_words_term ON words(term);

CREATE TABLE IF NOT EXISTS dict_lookups (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_dict_lookups_user ON dict_lookups(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS dict_book (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  mastery INTEGER NOT NULL DEFAULT 0 CHECK (mastery BETWEEN 0 AND 3),
  note TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, term)
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('english', 'ielts-reading', 'ielts-listening', 'ielts-writing', 'ielts-speaking')),
  paper_id TEXT NOT NULL,
  paper_title TEXT NOT NULL DEFAULT '',
  total_questions INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  score_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
  band DOUBLE PRECISION,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  writing TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '[]',
  habit_id BIGINT REFERENCES habits(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON exam_attempts(user_id, created_at DESC);

ALTER TABLE checkins DROP CONSTRAINT IF EXISTS checkins_source_check;
ALTER TABLE checkins ADD CONSTRAINT checkins_source_check
  CHECK (source IN ('manual', 'focus', 'run', 'exam'));
`;

/**
 * 主题色预设（TC-42）。
 *
 * 只加一列存"选了哪套预设"，配色本身仍在 CSS token 里 ——
 * 这样加预设不用动数据、也不用担心用户存了非法色值导致对比度崩掉。
 */
const ACCENT_SQL = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS accent TEXT NOT NULL DEFAULT 'teal';
`;

async function runMigration(db: Db) {
  await db.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       id BIGSERIAL PRIMARY KEY,
       name TEXT NOT NULL UNIQUE,
       applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  const applied = await db.query<{ name: string }>(
    `SELECT name FROM schema_migrations ORDER BY id`
  );
  const appliedSet = new Set(applied.rows.map((r) => r.name));

  const migrations = [
    { name: '001_init', sql: SCHEMA_SQL },
    { name: '002_templates', sql: TEMPLATE_SQL },
    { name: '003_drop_auth', sql: DROP_AUTH_SQL },
    { name: '004_runs', sql: RUN_SQL },
    { name: '005_english', sql: ENGLISH_SQL },
    /* TC-42：主题色预设。只加一列，不动整体配色体系；
       自由取色留到后续（要额外处理对比度与深色适配）。 */
    { name: '006_accent', sql: ACCENT_SQL },
  ];

  for (const migration of migrations) {
    if (appliedSet.has(migration.name)) continue;
    await db.transaction(async (query) => {
      for (const statement of splitSql(migration.sql)) {
        if (statement.trim()) await query(statement);
      }
      await query(`INSERT INTO schema_migrations (name) VALUES ($1)`, [migration.name]);
    });
  }
}

function splitSql(sql: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inString = false;
  let quote = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (inString) {
      current += ch;
      if (ch === quote) {
        if (sql[i + 1] === quote) {
          current += sql[i + 1];
          i++;
        } else {
          inString = false;
        }
      }
    } else if (ch === "'" || ch === '"') {
      inString = true;
      quote = ch;
      current += ch;
    } else if (ch === ';') {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current);
  return parts;
}

export async function createDb(databaseUrl?: string): Promise<Db> {
  const url = databaseUrl || config.databaseUrl;
  if (url) {
    const db = new PgDb(url);
    await acquireMigrationLock(db);
    try {
      await runMigration(db);
    } finally {
      await releaseMigrationLock(db);
    }
    return db;
  }
  // 持久化模式：DATA_DIR 可覆盖，默认使用项目内 server/data
  const dataDir = config.dataDir || defaultDataDir;
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const pgLite = new PGlite(dataDir);
  const db = new PGliteDb(pgLite);
  await runMigration(db);
  return db;
}

const MIGRATION_LOCK_KEY = 747001;

async function acquireMigrationLock(db: PgDb) {
  try {
    await db.query(`SELECT pg_advisory_lock($1)`, [MIGRATION_LOCK_KEY]);
  } catch {
    // 嵌入式数据库不支持 advisory lock 时忽略
  }
}

async function releaseMigrationLock(db: PgDb) {
  try {
    await db.query(`SELECT pg_advisory_unlock($1)`, [MIGRATION_LOCK_KEY]);
  } catch {
    // 忽略
  }
}

export function createDbFromPglite(pgLite: PGlite): Db {
  return new PGliteDb(pgLite);
}

/**
 * 在给定目标上开一个 PGlite 并跑迁移。
 * - 不传 target：内存库（测试用）
 * - `'idb://jiwei'`：浏览器 / App 内持久化到 IndexedDB（离线自用形态）
 * - 传目录路径：Node 侧落盘（与服务端 createDb 等价，但更直接）
 */
export async function createPgliteDb(target?: string): Promise<Db> {
  const pgLite = target ? new PGlite(target) : new PGlite();
  const db = new PGliteDb(pgLite);
  await runMigration(db);
  return db;
}

export async function createMemoryDb(): Promise<Db> {
  return createPgliteDb();
}
