import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { addDays, mondayOf, todayString } from '../src/date.js';
import { setupTest } from './helpers.js';

describe('统计与连续记录', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  async function createHabit(payload: Record<string, unknown>) {
    const res = await request(ctx.app)
      .post('/api/habits')
      .send({ icon: '📖', weeklyTarget: 1, weekdays: [], ...payload })
      .expect(201);
    return res.body.habit as { id: number; name: string };
  }

  async function habitsWithStats() {
    const res = await request(ctx.app).get('/api/habits').expect(200);
    return res.body.habits as { id: number; stats: { streak: number; todayDone: boolean; weekCount: number; totalCheckins: number } }[];
  }

  async function insertCheckins(habitId: number, dates: string[]) {
    for (const date of dates) {
      await ctx.db.query(
        `INSERT INTO checkins (habit_id, user_id, date, source) VALUES ($1, $2, $3, 'manual')`,
        [habitId, ctx.user.id, date]
      );
    }
  }

  it('每日习惯连续记录按天计算', async () => {
    const habit = await createHabit({ name: '阅读', frequencyType: 'daily' });
    const today = todayString();
    await insertCheckins(habit.id, [today, addDays(today, -1), addDays(today, -2)]);

    const stats = (await habitsWithStats()).find((h) => h.id === habit.id);
    expect(stats?.stats.streak).toBe(3);
    expect(stats?.stats.todayDone).toBe(true);
    expect(stats?.stats.totalCheckins).toBe(3);
  });

  it('每周习惯按达标周数计算连续记录', async () => {
    const habit = await createHabit({ name: '运动', frequencyType: 'weekly', weeklyTarget: 2 });
    const today = todayString();
    const monday = mondayOf(today);
    const prevMonday = addDays(monday, -7);
    await insertCheckins(habit.id, [prevMonday, addDays(prevMonday, 1), monday, addDays(monday, 1)]);

    const stats = (await habitsWithStats()).find((h) => h.id === habit.id);
    expect(stats?.stats.streak).toBe(2);
    expect(stats?.stats.weekCount).toBe(2);
  });

  it('指定星期习惯按计划日计算连续记录', async () => {
    const habit = await createHabit({
      name: '早睡',
      frequencyType: 'weekdays',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    });
    const today = todayString();
    await insertCheckins(habit.id, [today, addDays(today, -1), addDays(today, -2)]);

    const stats = (await habitsWithStats()).find((h) => h.id === habit.id);
    expect(stats?.stats.streak).toBe(3);
  });

  it('专注完成自动打卡并计入热力图与汇总', async () => {
    const habit = await createHabit({ name: '写作', frequencyType: 'daily' });
    const now = new Date();
    const start = new Date(now.getTime() - 25 * 60 * 1000);
    const today = todayString();

    const created = await request(ctx.app)
      .post('/api/focus-sessions')
      .send({
        plannedMinutes: 25,
        startedAt: start.toISOString(),
        endedAt: now.toISOString(),
        habitId: habit.id,
        completed: true,
        checkinDate: today,
      })
      .expect(201);
    expect(created.body.checkin).toBeTruthy();

    const month = today.slice(0, 7);
    const heatmap = await request(ctx.app).get(`/api/stats/heatmap?month=${month}`).expect(200);
    const day = heatmap.body.days.find((d: { date: string }) => d.date === today);
    expect(day.checkins).toBe(1);
    expect(day.focusMinutes).toBe(25);

    const focus = await request(ctx.app).get('/api/stats/focus').expect(200);
    expect(focus.body.totalMinutes).toBe(25);
    expect(focus.body.todayMinutes).toBe(25);
    expect(focus.body.perWeek).toHaveLength(8);
  });

  it('专注绑定不存在的习惯返回 404', async () => {
    const now = new Date();
    const res = await request(ctx.app)
      .post('/api/focus-sessions')
      .send({
        plannedMinutes: 25,
        startedAt: new Date(now.getTime() - 60000).toISOString(),
        endedAt: now.toISOString(),
        habitId: 999999,
        completed: true,
      });
    expect(res.status).toBe(404);
  });
});
