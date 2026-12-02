import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import type { CheckinRow, HabitRow } from '../services/stats.js';
import { computeHabitStats } from '../services/stats.js';
import { todayString } from '../date.js';

const habitSchema = z
  .object({
    name: z.string().trim().min(1, '名称不能为空').max(40),
    icon: z.string().trim().min(1).max(8).default('🌱'),
    frequencyType: z.enum(['daily', 'weekly', 'weekdays']).default('daily'),
    weeklyTarget: z.number().int().min(1).max(7).default(1),
    weekdays: z.array(z.number().int().min(0).max(6)).default([]),
    reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
    reminderEnabled: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    // 开了提醒却没给时间 → 这条习惯永远也不会触发，属于静默失效的配置漏洞
    if (value.reminderEnabled && !value.reminderTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '开启提醒后需要选择提醒时间',
        path: ['reminderTime'],
      });
    }
  });

const checkinSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  source: z.enum(['manual', 'focus']).default('manual'),
});

/** 形如 2026-13-40 也能过上一条正则，这里再确认它是真实存在的一天 */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function toHabitRow(row: HabitRow) {
  return {
    id: Number(row.id),
    name: row.name,
    icon: row.icon,
    frequencyType: row.frequency_type,
    weeklyTarget: row.weekly_target,
    weekdays: JSON.parse(row.weekdays) as number[],
    reminderTime: row.reminder_time,
    reminderEnabled: row.reminder_enabled,
  };
}

export function habitsRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const habits = await db.query<HabitRow>(
        `SELECT id, user_id, name, icon, frequency_type, weekly_target, weekdays,
                reminder_time, reminder_enabled
         FROM habits WHERE user_id = $1 ORDER BY created_at ASC`,
        [req.user!.id]
      );
      const checkins = await db.query<CheckinRow>(
        `SELECT id, habit_id, date, source FROM checkins WHERE user_id = $1 ORDER BY date DESC`,
        [req.user!.id]
      );
      const byHabit = new Map<string, CheckinRow[]>();
      for (const c of checkins.rows) {
        const list = byHabit.get(c.habit_id) ?? [];
        list.push(c);
        byHabit.set(c.habit_id, list);
      }
      const today = todayString();
      /* 今天的打卡 id 一起下发：客户端冷启动后才知道该删哪一条，
         否则「撤销打卡」只能靠本次会话里内存记下的 id（P0-02 的根因）。 */
      const todayIds = new Map<string, string>();
      for (const c of checkins.rows) {
        if (c.date === today) todayIds.set(c.habit_id, c.id);
      }
      const result = habits.rows.map((h) => ({
        ...toHabitRow(h),
        todayCheckinId: todayIds.has(h.id) ? Number(todayIds.get(h.id)) : null,
        stats: computeHabitStats(h, byHabit.get(h.id) ?? [], today),
      }));
      res.json({ habits: result });
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const body = habitSchema.parse(req.body);
      const created = await db.query<HabitRow>(
        `INSERT INTO habits (user_id, name, icon, frequency_type, weekly_target, weekdays, reminder_time, reminder_enabled)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, user_id, name, icon, frequency_type, weekly_target, weekdays, reminder_time, reminder_enabled`,
        [
          req.user!.id,
          body.name,
          body.icon,
          body.frequencyType,
          body.weeklyTarget,
          JSON.stringify(body.weekdays),
          body.reminderTime ?? null,
          body.reminderEnabled,
        ]
      );
      res.status(201).json({ habit: toHabitRow(created.rows[0]) });
    })
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const body = habitSchema.parse(req.body);
      const updated = await db.query<HabitRow>(
        `UPDATE habits SET name = $1, icon = $2, frequency_type = $3, weekly_target = $4,
                weekdays = $5, reminder_time = $6, reminder_enabled = $7
         WHERE id = $8 AND user_id = $9
         RETURNING id, user_id, name, icon, frequency_type, weekly_target, weekdays, reminder_time, reminder_enabled`,
        [
          body.name,
          body.icon,
          body.frequencyType,
          body.weeklyTarget,
          JSON.stringify(body.weekdays),
          body.reminderTime ?? null,
          body.reminderEnabled,
          id,
          req.user!.id,
        ]
      );
      if (!updated.rows[0]) {
        res.status(404).json({ error: '习惯不存在' });
        return;
      }
      res.json({ habit: toHabitRow(updated.rows[0]) });
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const result = await db.query(
        `DELETE FROM habits WHERE id = $1 AND user_id = $2 RETURNING id`,
        [id, req.user!.id]
      );
      if (!result.rows[0]) {
        res.status(404).json({ error: '习惯不存在' });
        return;
      }
      res.json({ message: '已删除' });
    })
  );

  router.post(
    '/:id/checkins',
    asyncHandler(async (req, res) => {
      const habitId = Number(req.params.id);
      const body = checkinSchema.parse(req.body);
      const date = body.date ?? todayString();
      const owned = await db.query<{ id: string }>(
        `SELECT id FROM habits WHERE id = $1 AND user_id = $2`,
        [habitId, req.user!.id]
      );
      if (!owned.rows[0]) {
        res.status(404).json({ error: '习惯不存在' });
        return;
      }
      const inserted = await db.query<CheckinRow>(
        `INSERT INTO checkins (habit_id, user_id, date, source)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (habit_id, date) DO NOTHING
         RETURNING id, habit_id, date, source`,
        [habitId, req.user!.id, date, body.source]
      );
      const checkin =
        inserted.rows[0] ??
        (
          await db.query<CheckinRow>(
            `SELECT id, habit_id, date, source FROM checkins WHERE habit_id = $1 AND date = $2`,
            [habitId, date]
          )
        ).rows[0];
      res.status(201).json({ checkin });
    })
  );

  /* 按「习惯 + 日期」撤销：天然幂等，不依赖客户端记住 checkin id。
     没打上卡时 changed=false，客户端据此提示「今天还没有打卡」而不是假成功。 */
  router.delete(
    '/:id/checkins',
    asyncHandler(async (req, res) => {
      const habitId = Number(req.params.id);
      const raw = typeof req.query.date === 'string' ? req.query.date : '';
      if (!isRealDate(raw)) {
        res.status(400).json({ error: 'date 需要 YYYY-MM-DD' });
        return;
      }
      const owned = await db.query<{ id: string }>(
        `SELECT id FROM habits WHERE id = $1 AND user_id = $2`,
        [habitId, req.user!.id]
      );
      if (!owned.rows[0]) {
        res.status(404).json({ error: '习惯不存在' });
        return;
      }
      const removed = await db.query<{ id: string }>(
        `DELETE FROM checkins
         WHERE habit_id = $1 AND user_id = $2 AND date = $3
         RETURNING id`,
        [habitId, req.user!.id, raw]
      );
      res.json({
        changed: Boolean(removed.rows[0]),
        checkinId: removed.rows[0] ? Number(removed.rows[0].id) : null,
      });
    })
  );

  router.post(
    '/from-template',
    asyncHandler(async (req, res) => {
      const { templateId } = z.object({ templateId: z.number().int() }).parse(req.body);
      const template = await db.query<HabitRow>(
        `SELECT id, name, icon, frequency_type, weekly_target, weekdays
         FROM templates WHERE id = $1`,
        [templateId]
      );
      const t = template.rows[0];
      if (!t) {
        res.status(404).json({ error: '模板不存在' });
        return;
      }
      const created = await db.query<HabitRow>(
        `INSERT INTO habits (user_id, name, icon, frequency_type, weekly_target, weekdays)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, user_id, name, icon, frequency_type, weekly_target, weekdays, reminder_time, reminder_enabled`,
        [req.user!.id, t.name, t.icon, t.frequency_type, t.weekly_target, t.weekdays]
      );
      res.status(201).json({ habit: toHabitRow(created.rows[0]) });
    })
  );

  return router;
}

export function checkinsRouter(db: Db): Router {
  const router = Router();

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const result = await db.query(
        `DELETE FROM checkins WHERE id = $1 AND user_id = $2 RETURNING id`,
        [id, req.user!.id]
      );
      if (!result.rows[0]) {
        res.status(404).json({ error: '打卡记录不存在' });
        return;
      }
      res.json({ message: '已撤销打卡' });
    })
  );

  return router;
}
