import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import type { CheckinRow, FocusSessionRow } from '../services/stats.js';
import { focusMinutesForDay } from '../services/stats.js';
import { addDays, daysInMonth, mondayOf, toDateString, todayString } from '../date.js';

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

export function statsRouter(db: Db): Router {
  const router = Router();

  // 只返回专注汇总；习惯与打卡统计由 /api/habits 提供，避免整份数据查两遍
  router.get(
    '/focus',
    asyncHandler(async (req, res) => {
      const userId = req.user!.id;
      const today = todayString();
      const sessions = await db.query<FocusSessionRow>(
        `SELECT id, habit_id, planned_minutes, started_at, ended_at, completed
         FROM focus_sessions WHERE user_id = $1 AND completed = true`,
        [userId]
      );

      const monday = mondayOf(today);
      const weekEnd = addDays(monday, 6);
      const todayMinutes = focusMinutesForDay(sessions.rows, today);
      const weekMinutes = sessions.rows
        .filter((s) => {
          const d = toDateString(new Date(s.ended_at));
          return d >= monday && d <= weekEnd;
        })
        .reduce((sum, s) => sum + s.planned_minutes, 0);
      const totalMinutes = sessions.rows.reduce((sum, s) => sum + s.planned_minutes, 0);

      const perWeek: { monday: string; minutes: number }[] = [];
      for (let i = 7; i >= 0; i--) {
        const weekMonday = addDays(monday, -i * 7);
        const weekEndDate = addDays(weekMonday, 6);
        const minutes = sessions.rows
          .filter((s) => {
            const d = toDateString(new Date(s.ended_at));
            return d >= weekMonday && d <= weekEndDate;
          })
          .reduce((sum, s) => sum + s.planned_minutes, 0);
        perWeek.push({ monday: weekMonday, minutes });
      }

      res.json({ todayMinutes, weekMinutes, totalMinutes, perWeek });
    })
  );

  router.get(
    '/running',
    asyncHandler(async (req, res) => {
      const userId = req.user!.id;
      const monday = mondayOf(todayString());
      const rows = await db.query<{
        started_at: string;
        duration_seconds: number;
        distance_meters: number;
      }>(`SELECT started_at, duration_seconds, distance_meters FROM runs WHERE user_id = $1`, [userId]);

      const weekDays = Array.from({ length: 7 }, (_, index) => {
        const date = addDays(monday, index);
        const dayRuns = rows.rows.filter((r) => toDateString(new Date(r.started_at)) === date);
        return {
          date,
          runs: dayRuns.length,
          distanceMeters: dayRuns.reduce((sum, r) => sum + r.distance_meters, 0),
          durationSeconds: dayRuns.reduce((sum, r) => sum + r.duration_seconds, 0),
        };
      });

      res.json({
        weekRuns: weekDays.reduce((sum, d) => sum + d.runs, 0),
        weekDistanceMeters: weekDays.reduce((sum, d) => sum + d.distanceMeters, 0),
        weekDurationSeconds: weekDays.reduce((sum, d) => sum + d.durationSeconds, 0),
        totalRuns: rows.rows.length,
        totalDistanceMeters: rows.rows.reduce((sum, r) => sum + r.distance_meters, 0),
        totalDurationSeconds: rows.rows.reduce((sum, r) => sum + r.duration_seconds, 0),
        weekDays,
      });
    })
  );

  router.get(
    '/heatmap',
    asyncHandler(async (req, res) => {
      const month = z
        .string()
        .regex(MONTH_PATTERN)
        .parse(req.query.month ?? todayString().slice(0, 7));
      const userId = req.user!.id;

      const checkins = await db.query<CheckinRow>(
        `SELECT id, habit_id, date, source FROM checkins
         WHERE user_id = $1 AND date LIKE $2`,
        [userId, `${month}-%`]
      );

      // 专注记录只取当月，前后各放宽一天以覆盖时区边界（最终按本地日期归位）
      const monthStart = `${month}-01`;
      const monthEnd = addDays(monthStart, daysInMonth(month));
      const sessions = await db.query<FocusSessionRow>(
        `SELECT id, habit_id, planned_minutes, started_at, ended_at, completed
         FROM focus_sessions
         WHERE user_id = $1 AND completed = true AND ended_at >= $2 AND ended_at < $3`,
        [userId, addDays(monthStart, -1), addDays(monthEnd, 1)]
      );

      const countByDate = new Map<string, number>();
      for (const c of checkins.rows) {
        countByDate.set(c.date, (countByDate.get(c.date) ?? 0) + 1);
      }

      const days: { date: string; checkins: number; focusMinutes: number }[] = [];
      const totalDays = daysInMonth(month);
      for (let day = 1; day <= totalDays; day++) {
        const date = `${month}-${String(day).padStart(2, '0')}`;
        days.push({
          date,
          checkins: countByDate.get(date) ?? 0,
          focusMinutes: focusMinutesForDay(sessions.rows, date),
        });
      }
      res.json({ month, days });
    })
  );

  return router;
}
