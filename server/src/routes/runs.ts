import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { maybeCheckin } from '../checkin.js';

const pointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  t: z.string().min(1),
  altitude: z.number().nullable().optional(),
  accuracy: z.number().nullable().optional(),
});

const splitSchema = z.object({
  seq: z.number().int().min(1).max(1000),
  distanceMeters: z.number().int().min(1),
  durationSeconds: z.number().int().min(1),
});

const runSchema = z.object({
  kind: z.enum(['outdoor', 'indoor']).default('outdoor'),
  planId: z.string().trim().max(40).nullable().optional(),
  startedAt: z.string().min(1),
  endedAt: z.string().min(1),
  durationSeconds: z.number().int().min(1).max(24 * 3600),
  distanceMeters: z.number().min(0).max(500_000),
  calories: z.number().int().min(0).max(20_000).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().trim().max(200).default(''),
  points: z.array(pointSchema).max(4000).default([]),
  splits: z.array(splitSchema).max(200).default([]),
});

type RunPayload = z.infer<typeof runSchema>;
type Query = Db['query'];

interface RunRow {
  id: string;
  kind: string;
  plan_id: string | null;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
  distance_meters: number;
  calories: number;
  avg_pace_seconds: number | null;
  best_pace_seconds: number | null;
  habit_id: string | null;
  note: string;
  habit_name?: string | null;
}

const RUN_COLUMNS = `r.id, r.kind, r.plan_id, r.started_at, r.ended_at, r.duration_seconds,
  r.distance_meters, r.calories, r.avg_pace_seconds, r.best_pace_seconds, r.habit_id, r.note`;

function toRunSummary(row: RunRow) {
  return {
    id: Number(row.id),
    kind: row.kind,
    planId: row.plan_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSeconds: row.duration_seconds,
    distanceMeters: row.distance_meters,
    calories: row.calories,
    avgPaceSeconds: row.avg_pace_seconds,
    bestPaceSeconds: row.best_pace_seconds,
    habitId: row.habit_id ? Number(row.habit_id) : null,
    habitName: row.habit_name ?? null,
    note: row.note,
  };
}

function paceSeconds(durationSeconds: number, distanceMeters: number): number | null {
  if (distanceMeters <= 0) return null;
  return Math.round(durationSeconds / (distanceMeters / 1000));
}

/** 轨迹点分批写入，避免单条 SQL 参数过多 */
async function insertPoints(query: Query, runId: string, points: RunPayload['points']) {
  const CHUNK = 400;
  for (let start = 0; start < points.length; start += CHUNK) {
    const chunk = points.slice(start, start + CHUNK);
    const values: unknown[] = [];
    const rows = chunk.map((point, index) => {
      const base = index * 7;
      values.push(
        runId,
        start + index,
        point.lat,
        point.lon,
        point.t,
        point.altitude ?? null,
        point.accuracy ?? null
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7})`;
    });
    await query(
      `INSERT INTO run_points (run_id, seq, lat, lon, t, altitude, accuracy) VALUES ${rows.join(', ')}`,
      values
    );
  }
}

async function insertSplits(query: Query, runId: string, splits: RunPayload['splits']) {
  if (splits.length === 0) return;
  const values: unknown[] = [];
  const rows = splits.map((split, index) => {
    const base = index * 4;
    values.push(runId, split.seq, split.distanceMeters, split.durationSeconds);
    return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`;
  });
  await query(
    `INSERT INTO run_splits (run_id, seq, distance_meters, duration_seconds) VALUES ${rows.join(', ')}`,
    values
  );
}

export function runsRouter(db: Db): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const body = runSchema.parse(req.body);
      const startedAt = new Date(body.startedAt);
      const endedAt = new Date(body.endedAt);
      if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime())) {
        res.status(400).json({ error: '时间格式不正确' });
        return;
      }
      if (endedAt <= startedAt) {
        res.status(400).json({ error: '结束时间必须晚于开始时间' });
        return;
      }

      const habitId = body.habitId ?? null;
      if (habitId) {
        const owned = await db.query<{ id: string }>(
          `SELECT id FROM habits WHERE id = $1 AND user_id = $2`,
          [habitId, req.user!.id]
        );
        if (!owned.rows[0]) {
          res.status(404).json({ error: '关联的习惯不存在' });
          return;
        }
      }

      const distanceMeters = Math.round(body.distanceMeters);
      const avgPace = paceSeconds(body.durationSeconds, distanceMeters);
      const splitPaces = body.splits
        .map((s) => paceSeconds(s.durationSeconds, s.distanceMeters))
        .filter((pace): pace is number => pace !== null && pace > 0);
      const bestPace = splitPaces.length > 0 ? Math.min(...splitPaces) : null;

      const created = await db.transaction(async (query) => {
        const inserted = await query<RunRow>(
          `INSERT INTO runs (user_id, habit_id, kind, plan_id, started_at, ended_at, duration_seconds,
                             distance_meters, calories, avg_pace_seconds, best_pace_seconds, note)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING id, kind, plan_id, started_at, ended_at, duration_seconds, distance_meters,
                     calories, avg_pace_seconds, best_pace_seconds, habit_id, note`,
          [
            req.user!.id,
            habitId,
            body.kind,
            body.planId ?? null,
            body.startedAt,
            body.endedAt,
            body.durationSeconds,
            distanceMeters,
            body.calories,
            avgPace,
            bestPace,
            body.note,
          ]
        );
        const run = inserted.rows[0];
        await insertPoints(query, run.id, body.points);
        await insertSplits(query, run.id, body.splits);
        return run;
      });

      const checkin = await maybeCheckin(db, req.user!.id, habitId, body.checkinDate, 'run');

      res.status(201).json({ run: toRunSummary(created), checkin });
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20) || 20));
      const offset = Math.max(0, Number(req.query.offset ?? 0) || 0);
      const rows = await db.query<RunRow>(
        `SELECT ${RUN_COLUMNS}, h.name AS habit_name
         FROM runs r LEFT JOIN habits h ON h.id = r.habit_id
         WHERE r.user_id = $1
         ORDER BY r.started_at DESC
         LIMIT $2 OFFSET $3`,
        [req.user!.id, limit, offset]
      );
      const total = await db.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM runs WHERE user_id = $1`,
        [req.user!.id]
      );
      res.json({ runs: rows.rows.map(toRunSummary), total: total.rows[0]?.n ?? 0 });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: '记录编号不正确' });
        return;
      }
      const found = await db.query<RunRow>(
        `SELECT ${RUN_COLUMNS}, h.name AS habit_name
         FROM runs r LEFT JOIN habits h ON h.id = r.habit_id
         WHERE r.id = $1 AND r.user_id = $2`,
        [id, req.user!.id]
      );
      const run = found.rows[0];
      if (!run) {
        res.status(404).json({ error: '跑步记录不存在' });
        return;
      }
      const points = await db.query<{
        seq: number;
        lat: number;
        lon: number;
        t: string;
        altitude: number | null;
        accuracy: number | null;
      }>(
        `SELECT seq, lat, lon, t, altitude, accuracy FROM run_points WHERE run_id = $1 ORDER BY seq ASC`,
        [id]
      );
      const splits = await db.query<{ seq: number; distance_meters: number; duration_seconds: number }>(
        `SELECT seq, distance_meters, duration_seconds FROM run_splits WHERE run_id = $1 ORDER BY seq ASC`,
        [id]
      );
      res.json({
        run: {
          ...toRunSummary(run),
          points: points.rows.map((p) => ({
            lat: p.lat,
            lon: p.lon,
            t: p.t,
            altitude: p.altitude,
            accuracy: p.accuracy,
          })),
          splits: splits.rows.map((s) => ({
            seq: s.seq,
            distanceMeters: s.distance_meters,
            durationSeconds: s.duration_seconds,
          })),
        },
      });
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const result = await db.query(
        `DELETE FROM runs WHERE id = $1 AND user_id = $2 RETURNING id`,
        [id, req.user!.id]
      );
      if (!result.rows[0]) {
        res.status(404).json({ error: '跑步记录不存在' });
        return;
      }
      res.json({ message: '已删除' });
    })
  );

  return router;
}
