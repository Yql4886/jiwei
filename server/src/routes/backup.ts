import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import type { AttemptRow } from '../attempts.js';
import type { FocusSessionRow, HabitRow, CheckinRow } from '../services/stats.js';

/**
 * 数据备份与恢复（P3-06）。
 *
 * 为什么放在服务端：网页版与 App 版的数据都在数据库里（App 内是 PGlite → IndexedDB），
 * 但**导出/导入必须走同一份逻辑**，否则两条构建形态会各写一套、迟早对不上。
 *
 * 设计要点：
 * 1. **用「习惯下标」代替 id**：备份文件里的 checkin/focus/run/attempt 都指 `habit: 0`，
 *    导入时映射成新库里的真实 id。这样跨设备/跨安装导入不会串到别人的记录上。
 * 2. **两种模式**：replace 先清空再写（换机恢复用）；merge 按「时间戳 / 习惯+日期」去重后追加
 *    （把手机备份并回电脑用），重复导入同一份文件不会翻倍。
 * 3. **整体事务**：任何一步失败全部回滚，不会留下「习惯进来了、打卡没进来」的半套数据。
 * 4. 音频库在 IndexedDB 里，服务端碰不到，只导出**清单**（册号/套/段/字节数），
 *    导入时不恢复音频，页面上要如实说明。
 */

const ISO = z.string().min(1).max(40);

const habitSchema = z.object({
  name: z.string().trim().min(1).max(40),
  icon: z.string().trim().min(1).max(8).default('🌱'),
  frequencyType: z.enum(['daily', 'weekly', 'weekdays']).default('daily'),
  weeklyTarget: z.number().int().min(1).max(7).default(1),
  weekdays: z.array(z.number().int().min(0).max(6)).default([]),
  reminderTime: z.string().max(5).nullable().optional(),
  reminderEnabled: z.boolean().default(false),
  createdAt: ISO.optional(),
});

const checkinSchema = z.object({
  habit: z.number().int().min(0),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.enum(['manual', 'focus', 'run', 'exam']).default('manual'),
  createdAt: ISO.optional(),
});

const focusSchema = z.object({
  habit: z.number().int().min(0).nullable().optional(),
  plannedMinutes: z.number().int().min(1).max(240),
  startedAt: ISO,
  endedAt: ISO,
  completed: z.boolean().default(true),
});

const pointSchema = z.object({
  seq: z.number().int().min(0),
  lat: z.number(),
  lon: z.number(),
  t: ISO,
  altitude: z.number().nullable().optional(),
  accuracy: z.number().nullable().optional(),
});

const splitSchema = z.object({
  seq: z.number().int().min(0),
  distanceMeters: z.number(),
  durationSeconds: z.number(),
});

const runSchema = z.object({
  habit: z.number().int().min(0).nullable().optional(),
  kind: z.enum(['outdoor', 'indoor']).default('outdoor'),
  planId: z.string().max(40).nullable().optional(),
  startedAt: ISO,
  endedAt: ISO,
  durationSeconds: z.number().int().min(0),
  distanceMeters: z.number().min(0),
  calories: z.number().int().min(0).default(0),
  avgPaceSeconds: z.number().int().nullable().optional(),
  bestPaceSeconds: z.number().int().nullable().optional(),
  note: z.string().max(2000).default(''),
  points: z.array(pointSchema).max(5000).default([]),
  splits: z.array(splitSchema).max(200).default([]),
});

const attemptSchema = z.object({
  habit: z.number().int().min(0).nullable().optional(),
  kind: z.enum(['english', 'ielts-reading', 'ielts-listening', 'ielts-writing', 'ielts-speaking']),
  paperId: z.string().max(80),
  paperTitle: z.string().max(200).default(''),
  totalQuestions: z.number().int().min(0).default(0),
  correctCount: z.number().int().min(0).default(0),
  scorePercent: z.number().min(0).max(100).default(0),
  band: z.number().nullable().optional(),
  durationSeconds: z.number().int().min(0).default(0),
  writing: z.string().max(40000).default(''),
  detail: z.unknown().optional(),
  createdAt: ISO.optional(),
});

const audioSchema = z.object({
  book: z.number().int(),
  tests: z.number().int().min(0),
  sections: z.number().int().min(0),
  bytes: z.number().min(0).default(0),
});

const backupSchema = z.object({
  format: z.literal('jiwei-backup'),
  version: z.number().int().min(1).max(10),
  exportedAt: ISO.optional(),
  settings: z
    .object({
      themeMode: z.enum(['auto', 'light', 'dark']).optional(),
      accent: z.string().max(20).optional(),
    })
    .optional(),
  habits: z.array(habitSchema).max(500).default([]),
  checkins: z.array(checkinSchema).max(30000).default([]),
  focusSessions: z.array(focusSchema).max(20000).default([]),
  runs: z.array(runSchema).max(5000).default([]),
  attempts: z.array(attemptSchema).max(20000).default([]),
  audio: z.array(audioSchema).max(100).optional(),
});

const importSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  data: backupSchema,
});

function toIso(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function backupRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const userId = req.user!.id;
      const [habits, checkins, focus, runs, points, splits, attempts, user] = await Promise.all([
        db.query<HabitRow>(
          `SELECT id, name, icon, frequency_type, weekly_target, weekdays, reminder_time,
                  reminder_enabled, created_at FROM habits WHERE user_id = $1 ORDER BY id`,
          [userId]
        ),
        db.query<CheckinRow & { created_at: string }>(
          `SELECT id, habit_id, date, source, created_at FROM checkins WHERE user_id = $1 ORDER BY id`,
          [userId]
        ),
        db.query<FocusSessionRow & { created_at: string }>(
          `SELECT id, habit_id, planned_minutes, started_at, ended_at, completed, created_at
           FROM focus_sessions WHERE user_id = $1 ORDER BY id`,
          [userId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT id, habit_id, kind, plan_id, started_at, ended_at, duration_seconds,
                  distance_meters, calories, avg_pace_seconds, best_pace_seconds, note, created_at
           FROM runs WHERE user_id = $1 ORDER BY id`,
          [userId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT p.run_id, p.seq, p.lat, p.lon, p.t, p.altitude, p.accuracy
           FROM run_points p JOIN runs r ON r.id = p.run_id
           WHERE r.user_id = $1 ORDER BY p.run_id, p.seq`,
          [userId]
        ),
        db.query<Record<string, unknown>>(
          `SELECT s.run_id, s.seq, s.distance_meters, s.duration_seconds
           FROM run_splits s JOIN runs r ON r.id = s.run_id
           WHERE r.user_id = $1 ORDER BY s.run_id, s.seq`,
          [userId]
        ),
        db.query<AttemptRow>(`SELECT * FROM exam_attempts WHERE user_id = $1 ORDER BY id`, [userId]),
        db.query<{ theme_mode: string; accent: string }>(
          `SELECT theme_mode, accent FROM users WHERE id = $1`,
          [userId]
        ),
      ]);

      const habitIndex = new Map<string, number>();
      habits.rows.forEach((habit, index) => habitIndex.set(habit.id, index));
      const byHabit = (id: unknown): number | null =>
        typeof id === 'string' && habitIndex.has(id) ? habitIndex.get(id)! : null;

      const pointsByRun = new Map<string, unknown[]>();
      for (const point of points.rows) {
        const list = pointsByRun.get(String(point.run_id)) ?? [];
        list.push({
          seq: Number(point.seq),
          lat: Number(point.lat),
          lon: Number(point.lon),
          t: toIso(point.t),
          altitude: point.altitude === null ? null : Number(point.altitude),
          accuracy: point.accuracy === null ? null : Number(point.accuracy),
        });
        pointsByRun.set(String(point.run_id), list);
      }
      const splitsByRun = new Map<string, unknown[]>();
      for (const split of splits.rows) {
        const list = splitsByRun.get(String(split.run_id)) ?? [];
        list.push({
          seq: Number(split.seq),
          distanceMeters: Number(split.distance_meters),
          durationSeconds: Number(split.duration_seconds),
        });
        splitsByRun.set(String(split.run_id), list);
      }

      res.json({
        format: 'jiwei-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        settings: {
          themeMode: user.rows[0]?.theme_mode ?? 'auto',
          accent: user.rows[0]?.accent ?? 'teal',
        },
        habits: habits.rows.map((habit) => ({
          name: habit.name,
          icon: habit.icon,
          frequencyType: habit.frequency_type,
          weeklyTarget: habit.weekly_target,
          weekdays: JSON.parse(habit.weekdays) as number[],
          reminderTime: habit.reminder_time,
          reminderEnabled: habit.reminder_enabled,
          createdAt: toIso(habit.created_at),
        })),
        checkins: checkins.rows.map((row) => ({
          habit: byHabit(row.habit_id) ?? 0,
          date: row.date,
          source: row.source,
          createdAt: toIso(row.created_at),
        })),
        focusSessions: focus.rows.map((row) => ({
          habit: byHabit(row.habit_id),
          plannedMinutes: row.planned_minutes,
          startedAt: toIso(row.started_at),
          endedAt: toIso(row.ended_at),
          completed: row.completed,
        })),
        runs: runs.rows.map((row) => ({
          habit: byHabit(row.habit_id),
          kind: row.kind,
          planId: row.plan_id,
          startedAt: toIso(row.started_at),
          endedAt: toIso(row.ended_at),
          durationSeconds: Number(row.duration_seconds),
          distanceMeters: Number(row.distance_meters),
          calories: Number(row.calories),
          avgPaceSeconds: row.avg_pace_seconds === null ? null : Number(row.avg_pace_seconds),
          bestPaceSeconds: row.best_pace_seconds === null ? null : Number(row.best_pace_seconds),
          note: row.note,
          points: pointsByRun.get(String(row.id)) ?? [],
          splits: splitsByRun.get(String(row.id)) ?? [],
        })),
        attempts: attempts.rows.map((row) => ({
          habit: byHabit(row.habit_id),
          kind: row.kind,
          paperId: row.paper_id,
          paperTitle: row.paper_title,
          totalQuestions: row.total_questions,
          correctCount: row.correct_count,
          scorePercent: row.score_percent,
          band: row.band === null ? null : Number(row.band),
          durationSeconds: row.duration_seconds,
          writing: row.writing,
          detail: (() => {
            try {
              return JSON.parse(row.detail) as unknown;
            } catch {
              return [];
            }
          })(),
          createdAt: toIso(row.created_at),
        })),
      });
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const { mode, data } = importSchema.parse(req.body);
      const userId = req.user!.id;

      const result = await db.transaction(async (query) => {
        if (mode === 'replace') {
          /* 顺序：先删引用 habits 的表，再删 habits（外键 SET NULL / CASCADE 混用，顺序要对） */
          await query(`DELETE FROM runs WHERE user_id = $1`, [userId]);
          await query(`DELETE FROM exam_attempts WHERE user_id = $1`, [userId]);
          await query(`DELETE FROM focus_sessions WHERE user_id = $1`, [userId]);
          await query(`DELETE FROM checkins WHERE user_id = $1`, [userId]);
          await query(`DELETE FROM habits WHERE user_id = $1`, [userId]);
        }

        const habitIds: string[] = [];
        for (const habit of data.habits) {
          if (mode === 'merge') {
            const existing = await query<{ id: string }>(
              `SELECT id FROM habits WHERE user_id = $1 AND name = $2 LIMIT 1`,
              [userId, habit.name]
            );
            if (existing.rows[0]) {
              habitIds.push(existing.rows[0].id);
              continue;
            }
          }
          const inserted = await query<{ id: string }>(
            `INSERT INTO habits (user_id, name, icon, frequency_type, weekly_target, weekdays,
                                 reminder_time, reminder_enabled, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, now()))
             RETURNING id`,
            [
              userId,
              habit.name,
              habit.icon,
              habit.frequencyType,
              habit.weeklyTarget,
              JSON.stringify(habit.weekdays),
              habit.reminderTime ?? null,
              habit.reminderEnabled,
              habit.createdAt ?? null,
            ]
          );
          habitIds.push(inserted.rows[0].id);
        }
        const habitAt = (index: number | null | undefined): string | null =>
          index !== null && index !== undefined && habitIds[index] ? habitIds[index] : null;

        let checkins = 0;
        for (const item of data.checkins) {
          const habitId = habitAt(item.habit);
          if (!habitId) continue;
          const inserted = await query(
            `INSERT INTO checkins (habit_id, user_id, date, source, created_at)
             VALUES ($1, $2, $3, $4, COALESCE($5, now()))
             ON CONFLICT (habit_id, date) DO NOTHING
             RETURNING id`,
            [habitId, userId, item.date, item.source, item.createdAt ?? null]
          );
          if (inserted.rows[0]) checkins += 1;
        }

        let focusSessions = 0;
        for (const item of data.focusSessions) {
          const inserted = await query(
            `INSERT INTO focus_sessions (user_id, habit_id, planned_minutes, started_at, ended_at, completed)
             SELECT $1, $2, $3, $4, $5, $6
             WHERE NOT EXISTS (
               SELECT 1 FROM focus_sessions
               WHERE user_id = $1 AND started_at = $4 AND ended_at = $5
             )
             RETURNING id`,
            [
              userId,
              habitAt(item.habit),
              item.plannedMinutes,
              item.startedAt,
              item.endedAt,
              item.completed,
            ]
          );
          if (inserted.rows[0]) focusSessions += 1;
        }

        let runs = 0;
        let points = 0;
        for (const item of data.runs) {
          const inserted = await query<{ id: string }>(
            `INSERT INTO runs (user_id, habit_id, kind, plan_id, started_at, ended_at,
                               duration_seconds, distance_meters, calories,
                               avg_pace_seconds, best_pace_seconds, note)
             SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
             WHERE NOT EXISTS (
               SELECT 1 FROM runs WHERE user_id = $1 AND started_at = $5 AND ended_at = $6
             )
             RETURNING id`,
            [
              userId,
              habitAt(item.habit),
              item.kind,
              item.planId ?? null,
              item.startedAt,
              item.endedAt,
              item.durationSeconds,
              item.distanceMeters,
              item.calories,
              item.avgPaceSeconds ?? null,
              item.bestPaceSeconds ?? null,
              item.note,
            ]
          );
          const runId = inserted.rows[0]?.id;
          if (!runId) continue;
          runs += 1;

          for (let index = 0; index < item.points.length; index += 200) {
            const batch = item.points.slice(index, index + 200);
            const values: unknown[] = [];
            const tuples = batch.map((point, offset) => {
              const base = offset * 7;
              values.push(
                runId,
                point.seq,
                point.lat,
                point.lon,
                point.t,
                point.altitude ?? null,
                point.accuracy ?? null
              );
              return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`;
            });
            await query(
              `INSERT INTO run_points (run_id, seq, lat, lon, t, altitude, accuracy)
               VALUES ${tuples.join(', ')}`,
              values
            );
            points += batch.length;
          }

          for (const split of item.splits) {
            await query(
              `INSERT INTO run_splits (run_id, seq, distance_meters, duration_seconds)
               VALUES ($1, $2, $3, $4)`,
              [runId, split.seq, split.distanceMeters, split.durationSeconds]
            );
          }
        }

        let attempts = 0;
        for (const item of data.attempts) {
          const inserted = await query(
            `INSERT INTO exam_attempts (user_id, kind, paper_id, paper_title, total_questions,
                                        correct_count, score_percent, band, duration_seconds,
                                        writing, detail, habit_id, created_at)
             SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13, now())
             WHERE NOT EXISTS (
               SELECT 1 FROM exam_attempts
               WHERE user_id = $1 AND kind = $2 AND paper_id = $3 AND created_at = COALESCE($13, now())
             )
             RETURNING id`,
            [
              userId,
              item.kind,
              item.paperId,
              item.paperTitle,
              item.totalQuestions,
              item.correctCount,
              item.scorePercent,
              item.band ?? null,
              item.durationSeconds,
              item.writing,
              JSON.stringify(item.detail ?? []),
              habitAt(item.habit),
              item.createdAt ?? null,
            ]
          );
          if (inserted.rows[0]) attempts += 1;
        }

        if (data.settings?.themeMode) {
          await query(`UPDATE users SET theme_mode = $1 WHERE id = $2`, [
            data.settings.themeMode,
            userId,
          ]);
          req.user!.theme_mode = data.settings.themeMode;
        }
        if (data.settings?.accent) {
          await query(`UPDATE users SET accent = $1 WHERE id = $2`, [data.settings.accent, userId]);
          req.user!.accent = data.settings.accent;
        }

        return {
          habits: habitIds.length,
          checkins,
          focusSessions,
          runs,
          runPoints: points,
          attempts,
        };
      });

      res.status(201).json({ mode, imported: result });
    })
  );

  return router;
}
