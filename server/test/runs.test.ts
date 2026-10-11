import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { todayString } from '../src/date.js';
import { setupTest } from './helpers.js';

describe('跑步记录', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  function buildPoints(count = 6) {
    const base = Date.now() - count * 60_000;
    return Array.from({ length: count }, (_, index) => ({
      lat: 31.23 + index * 0.0005,
      lon: 121.47 + index * 0.0006,
      t: new Date(base + index * 60_000).toISOString(),
      accuracy: 8,
    }));
  }

  async function createHabit(name = '晨跑') {
    const res = await request(ctx.app)
      .post('/api/habits')
      .send({ name, icon: '🏃', frequencyType: 'daily', weeklyTarget: 1, weekdays: [] })
      .expect(201);
    return res.body.habit as { id: number; name: string };
  }

  function runPayload(overrides: Record<string, unknown> = {}) {
    const now = new Date();
    const start = new Date(now.getTime() - 30 * 60 * 1000);
    return {
      kind: 'outdoor',
      planId: 'easy30',
      startedAt: start.toISOString(),
      endedAt: now.toISOString(),
      durationSeconds: 1800,
      distanceMeters: 5000,
      calories: 320,
      points: buildPoints(),
      splits: [
        { seq: 1, distanceMeters: 1000, durationSeconds: 340 },
        { seq: 2, distanceMeters: 1000, durationSeconds: 330 },
      ],
      ...overrides,
    };
  }

  it('创建跑步记录：保存轨迹、分段与配速汇总', async () => {
    const res = await request(ctx.app).post('/api/runs').send(runPayload()).expect(201);
    expect(res.body.run.distanceMeters).toBe(5000);
    expect(res.body.run.avgPaceSeconds).toBe(360); // 1800 秒 / 5 公里
    expect(res.body.run.bestPaceSeconds).toBe(330);
    expect(res.body.run.planId).toBe('easy30');
    expect(res.body.checkin).toBeFalsy();

    const detail = await request(ctx.app).get(`/api/runs/${res.body.run.id}`).expect(200);
    expect(detail.body.run.points).toHaveLength(6);
    expect(detail.body.run.points[0].accuracy).toBe(8);
    expect(detail.body.run.splits).toHaveLength(2);
    expect(detail.body.run.splits[1].durationSeconds).toBe(330);
  });

  it('列表按开始时间倒序并返回总数', async () => {
    const now = Date.now();
    await request(ctx.app)
      .post('/api/runs')
      .send(
        runPayload({
          startedAt: new Date(now - 7200_000).toISOString(),
          endedAt: new Date(now - 5400_000).toISOString(),
          planId: 'free',
        })
      )
      .expect(201);
    await request(ctx.app).post('/api/runs').send(runPayload()).expect(201);

    const list = await request(ctx.app).get('/api/runs?limit=10').expect(200);
    expect(list.body.total).toBe(2);
    expect(list.body.runs).toHaveLength(2);
    expect(new Date(list.body.runs[0].startedAt).getTime()).toBeGreaterThan(
      new Date(list.body.runs[1].startedAt).getTime()
    );
    // 列表不带轨迹点，只有摘要
    expect(list.body.runs[0].points).toBeUndefined();
  });

  it('关联习惯时跑完自动打卡，并计入本周进度', async () => {
    const habit = await createHabit('晨跑');
    const res = await request(ctx.app)
      .post('/api/runs')
      .send(runPayload({ habitId: habit.id, checkinDate: todayString() }))
      .expect(201);
    expect(res.body.checkin).toBeTruthy();
    expect(res.body.checkin.source).toBe('run');

    const list = await request(ctx.app).get('/api/habits').expect(200);
    const saved = list.body.habits.find((h: { id: number }) => h.id === habit.id);
    expect(saved.stats.todayDone).toBe(true);
    expect(saved.stats.weekCount).toBe(1);

    const detail = await request(ctx.app).get(`/api/runs/${res.body.run.id}`).expect(200);
    expect(detail.body.run.habitName).toBe('晨跑');
  });

  it('参数非法时给出明确错误', async () => {
    const bad = await request(ctx.app)
      .post('/api/runs')
      .send(runPayload({ durationSeconds: 0 }));
    expect(bad.status).toBe(400);

    const now = new Date();
    const reversed = await request(ctx.app)
      .post('/api/runs')
      .send(
        runPayload({
          startedAt: now.toISOString(),
          endedAt: new Date(now.getTime() - 60_000).toISOString(),
        })
      );
    expect(reversed.status).toBe(400);

    const missingHabit = await request(ctx.app)
      .post('/api/runs')
      .send(runPayload({ habitId: 999999, checkinDate: todayString() }));
    expect(missingHabit.status).toBe(404);
  });

  it('统计接口汇总本周与累计跑量', async () => {
    await request(ctx.app).post('/api/runs').send(runPayload()).expect(201);
    await request(ctx.app)
      .post('/api/runs')
      .send(runPayload({ distanceMeters: 3000, durationSeconds: 1200, points: [], splits: [] }))
      .expect(201);

    const stats = await request(ctx.app).get('/api/stats/running').expect(200);
    expect(stats.body.weekRuns).toBe(2);
    expect(stats.body.weekDistanceMeters).toBe(8000);
    expect(stats.body.totalDistanceMeters).toBe(8000);
    expect(stats.body.weekDays).toHaveLength(7);
    expect(stats.body.weekDays.reduce((sum: number, d: { runs: number }) => sum + d.runs, 0)).toBe(2);
  });

  it('删除记录会级联删除轨迹点与分段', async () => {
    const created = await request(ctx.app).post('/api/runs').send(runPayload()).expect(201);
    const runId = created.body.run.id;

    await request(ctx.app).delete(`/api/runs/${runId}`).expect(200);
    await request(ctx.app).get(`/api/runs/${runId}`).expect(404);

    const points = await ctx.db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM run_points WHERE run_id = $1`,
      [runId]
    );
    const splits = await ctx.db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM run_splits WHERE run_id = $1`,
      [runId]
    );
    expect(points.rows[0].n).toBe(0);
    expect(splits.rows[0].n).toBe(0);
  });
});
