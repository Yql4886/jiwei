import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { setupTest } from './helpers.js';

/**
 * 备份/恢复（P3-06）。
 *
 * 验收口径就是方案 R-20：导出 → 清空 → 导入 → 数据完整回来；
 * 另外必须保证「同一份文件 merge 两次不翻倍」，否则用户每导一次就多一份记录。
 */

async function seed(ctx: Awaited<ReturnType<typeof setupTest>>) {
  const habit = (
    await request(ctx.app)
      .post('/api/habits')
      .send({
        name: '阅读 20 分钟',
        icon: '📖',
        frequencyType: 'daily',
        weeklyTarget: 1,
        weekdays: [],
      })
      .expect(201)
  ).body.habit;

  await request(ctx.app)
    .post(`/api/habits/${habit.id}/checkins`)
    .send({ date: '2026-11-20', source: 'manual' })
    .expect(201);

  await request(ctx.app)
    .post('/api/focus-sessions')
    .send({
      habitId: habit.id,
      plannedMinutes: 25,
      startedAt: '2026-11-20T09:00:00.000Z',
      endedAt: '2026-11-20T09:25:00.000Z',
      completed: true,
    })
    .expect(201);

  await request(ctx.app)
    .post('/api/runs')
    .send({
      kind: 'outdoor',
      startedAt: '2026-11-20T10:00:00.000Z',
      endedAt: '2026-11-20T10:02:00.000Z',
      durationSeconds: 120,
      distanceMeters: 320,
      calories: 21,
      habitId: habit.id,
      points: [
        { lat: 31.23, lon: 121.47, t: '2026-11-20T10:00:00.000Z', accuracy: 8 },
        { lat: 31.231, lon: 121.471, t: '2026-11-20T10:00:30.000Z', accuracy: 9 },
      ],
      splits: [{ seq: 1, distanceMeters: 320, durationSeconds: 120 }],
    })
    .expect(201);

  await request(ctx.app)
    .post('/api/ielts/listening/paper/book-14-test-1/submit')
    .send({
      answers: {
        '1': 'canadian',
        '2': 'furniture',
        '3': 'park',
        '4': '250',
        '5': 'phone',
        '6': '10 September',
        '7': 'museum',
        '8': 'time',
        '9': 'blonde',
        '10': '87954 82361',
      },
      durationSeconds: 300,
    })
    .expect(201);

  return habit;
}

async function counts(ctx: Awaited<ReturnType<typeof setupTest>>) {
  const habits = await request(ctx.app).get('/api/habits').expect(200);
  const runs = await request(ctx.app).get('/api/runs').expect(200);
  const attempts = await request(ctx.app).get('/api/ielts/attempts?limit=50').expect(200);
  return {
    habits: habits.body.habits.length,
    todayCheckins: habits.body.habits[0]?.stats.totalCheckins ?? 0,
    runs: runs.body.runs.length,
    attempts: attempts.body.attempts.length,
  };
}

describe('数据备份与恢复', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('导出包含习惯/打卡/专注/跑步/成绩，且格式可回灌', async () => {
    await seed(ctx);
    const exported = await request(ctx.app).get('/api/backup').expect(200);
    const data = exported.body;

    expect(data.format).toBe('jiwei-backup');
    expect(data.version).toBe(1);
    expect(data.habits).toHaveLength(1);
    expect(data.habits[0].name).toBe('阅读 20 分钟');
    expect(data.checkins).toHaveLength(1);
    expect(data.focusSessions).toHaveLength(1);
    expect(data.runs).toHaveLength(1);
    expect(data.runs[0].points).toHaveLength(2);
    expect(data.runs[0].splits).toHaveLength(1);
    expect(data.attempts).toHaveLength(1);
    expect(data.attempts[0].paperId).toBe('book-14-test-1');
    /* 备份里不出现数据库主键：靠习惯下标关联，跨库导入才不会串 */
    expect(JSON.stringify(data.checkins)).not.toContain('"id"');
  });

  it('replace：清空后导入，数据完整恢复', async () => {
    await seed(ctx);
    const data = (await request(ctx.app).get('/api/backup').expect(200)).body;
    const before = await counts(ctx);

    /* 模拟换机：先清空（直接调 replace 时也会清）*/
    const imported = await request(ctx.app)
      .post('/api/backup')
      .send({ mode: 'replace', data })
      .expect(201);
    expect(imported.body.imported.habits).toBe(1);

    const after = await counts(ctx);
    expect(after).toEqual(before);

    const runs = await request(ctx.app).get('/api/runs').expect(200);
    expect(runs.body.runs[0].distanceMeters).toBeCloseTo(320, 0);
    const detail = await request(ctx.app).get(`/api/runs/${runs.body.runs[0].id}`).expect(200);
    expect(detail.body.run.points).toHaveLength(2);
  });

  it('merge：同一份备份导两次不翻倍', async () => {
    await seed(ctx);
    const data = (await request(ctx.app).get('/api/backup').expect(200)).body;
    const before = await counts(ctx);

    await request(ctx.app).post('/api/backup').send({ mode: 'merge', data }).expect(201);
    await request(ctx.app).post('/api/backup').send({ mode: 'merge', data }).expect(201);

    const after = await counts(ctx);
    expect(after).toEqual(before);
  });

  it('结构不对的备份被拒（400）', async () => {
    await request(ctx.app)
      .post('/api/backup')
      .send({ mode: 'merge', data: { format: 'something-else' } })
      .expect(400);
    await request(ctx.app)
      .post('/api/backup')
      .send({ mode: 'merge', data: { format: 'jiwei-backup', version: 1, checkins: [{ date: 'x' }] } })
      .expect(400);
  });
});
