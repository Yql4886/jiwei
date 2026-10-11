import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import type { FocusSessionRow } from '../services/stats.js';

const focusSchema = z.object({
  plannedMinutes: z.number().int().min(1).max(240),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  habitId: z.number().int().nullable().optional(),
  completed: z.boolean().default(true),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

interface CheckinRow {
  id: string;
  habit_id: string;
  date: string;
  source: string;
}

export function focusRouter(db: Db): Router {
  const router = Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const body = focusSchema.parse(req.body);
      if (new Date(body.endedAt) <= new Date(body.startedAt)) {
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
          res.status(404).json({ error: '绑定的习惯不存在' });
          return;
        }
      }

      const inserted = await db.query<FocusSessionRow>(
        `INSERT INTO focus_sessions (user_id, habit_id, planned_minutes, started_at, ended_at, completed)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, habit_id, planned_minutes, started_at, ended_at, completed`,
        [req.user!.id, habitId, body.plannedMinutes, body.startedAt, body.endedAt, body.completed]
      );
      const session = inserted.rows[0];

      let checkin: CheckinRow | null = null;
      if (body.completed && habitId && body.checkinDate) {
        const result = await db.query<CheckinRow>(
          `INSERT INTO checkins (habit_id, user_id, date, source)
           VALUES ($1, $2, $3, 'focus')
           ON CONFLICT (habit_id, date) DO NOTHING
           RETURNING id, habit_id, date, source`,
          [habitId, req.user!.id, body.checkinDate]
        );
        checkin = result.rows[0] ?? null;
      }
      res.status(201).json({ session, checkin });
    })
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const from = (req.query.from as string | undefined) ?? new Date(Date.now() - 90 * 86400000).toISOString();
      const to = (req.query.to as string | undefined) ?? new Date().toISOString();
      const result = await db.query<FocusSessionRow>(
        `SELECT id, habit_id, planned_minutes, started_at, ended_at, completed
         FROM focus_sessions
         WHERE user_id = $1 AND ended_at >= $2 AND ended_at <= $3
         ORDER BY ended_at DESC`,
        [req.user!.id, from, to]
      );
      res.json({ sessions: result.rows });
    })
  );

  return router;
}
