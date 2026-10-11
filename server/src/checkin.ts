import type { Db } from './db.js';

export interface CheckinRow {
  id: string;
  habit_id: string;
  date: string;
  source: string;
}

/**
 * 学习/运动类动作完成后给关联习惯打卡。
 * 同一天同一习惯只会有一条（ON CONFLICT DO NOTHING），已打过就返回 null。
 */
export async function maybeCheckin(
  db: Db,
  userId: string,
  habitId: number | null | undefined,
  date: string | undefined,
  source: 'run' | 'exam'
): Promise<CheckinRow | null> {
  if (!habitId || !date) return null;
  const owned = await db.query<{ id: string }>(
    `SELECT id FROM habits WHERE id = $1 AND user_id = $2`,
    [habitId, userId]
  );
  if (!owned.rows[0]) return null;

  const inserted = await db.query<CheckinRow>(
    `INSERT INTO checkins (habit_id, user_id, date, source)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (habit_id, date) DO NOTHING
     RETURNING id, habit_id, date, source`,
    [habitId, userId, date, source]
  );
  return inserted.rows[0] ?? null;
}
