import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { setupTest } from './helpers.js';

describe('习惯与打卡', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('创建、查看、编辑、删除习惯', async () => {
    const created = await request(ctx.app)
      .post('/api/habits')
      .send({
        name: '喝水 8 杯',
        icon: '💧',
        frequencyType: 'daily',
        weeklyTarget: 1,
        weekdays: [],
        reminderTime: '20:00',
        reminderEnabled: true,
      })
      .expect(201);
    const habit = created.body.habit;
    expect(habit.name).toBe('喝水 8 杯');
    expect(habit.reminderTime).toBe('20:00');

    const list = await request(ctx.app).get('/api/habits').expect(200);
    expect(list.body.habits).toHaveLength(1);
    expect(list.body.habits[0].stats.todayDone).toBe(false);

    const updated = await request(ctx.app)
      .put(`/api/habits/${habit.id}`)
      .send({
        name: '喝水 10 杯',
        icon: '💧',
        frequencyType: 'daily',
        weeklyTarget: 1,
        weekdays: [],
        reminderEnabled: false,
      })
      .expect(200);
    expect(updated.body.habit.name).toBe('喝水 10 杯');

    await request(ctx.app).delete(`/api/habits/${habit.id}`).expect(200);
    const afterDelete = await request(ctx.app).get('/api/habits').expect(200);
    expect(afterDelete.body.habits).toHaveLength(0);
  });

  it('名称非法时返回 400', async () => {
    const res = await request(ctx.app).post('/api/habits').send({ name: '   ' });
    expect(res.status).toBe(400);
  });

  it('一键打卡、重复打卡幂等、撤销打卡', async () => {
    const habit = (
      await request(ctx.app)
        .post('/api/habits')
        .send({ name: '冥想', icon: '🧘', frequencyType: 'daily', weeklyTarget: 1, weekdays: [] })
        .expect(201)
    ).body.habit;

    const first = await request(ctx.app).post(`/api/habits/${habit.id}/checkins`).send({}).expect(201);
    const checkinId = first.body.checkin.id;
    const second = await request(ctx.app).post(`/api/habits/${habit.id}/checkins`).send({}).expect(201);
    expect(second.body.checkin.id).toBe(checkinId);

    const list = await request(ctx.app).get('/api/habits').expect(200);
    expect(list.body.habits[0].stats.todayDone).toBe(true);
    expect(list.body.habits[0].stats.streak).toBeGreaterThanOrEqual(1);

    await request(ctx.app).delete(`/api/checkins/${checkinId}`).expect(200);
    const afterUndo = await request(ctx.app).get('/api/habits').expect(200);
    expect(afterUndo.body.habits[0].stats.todayDone).toBe(false);
  });

  it('打卡/编辑不存在的习惯返回 404', async () => {
    await request(ctx.app).post('/api/habits/999999/checkins').send({}).expect(404);
    await request(ctx.app).delete('/api/habits/999999').expect(404);
  });

  it('从模板创建习惯', async () => {
    const templates = await request(ctx.app).get('/api/templates').expect(200);
    expect(templates.body.templates.length).toBeGreaterThanOrEqual(8);
    const template = templates.body.templates[0];
    const created = await request(ctx.app)
      .post('/api/habits/from-template')
      .send({ templateId: template.id })
      .expect(201);
    expect(created.body.habit.name).toBe(template.name);
    expect(created.body.habit.frequencyType).toBe(template.frequencyType);
  });
});
