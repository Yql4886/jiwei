import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { resolveLocalUser } from '../src/user.js';
import { setupTest } from './helpers.js';

describe('单机用户（无登录）', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('无需登录即可访问接口，且库里只有一个用户', async () => {
    const me = await request(ctx.app).get('/api/me').expect(200);
    expect(me.body.user.username).toBe(ctx.user.username);
    expect(me.body.user).not.toHaveProperty('email');

    const count = await ctx.db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
    expect(count.rows[0].n).toBe(1);

    await request(ctx.app).get('/api/habits').expect(200);
    await request(ctx.app).get('/api/templates').expect(200);
  });

  it('重复解析仍返回同一个用户', async () => {
    const again = await resolveLocalUser(ctx.db);
    expect(again.id).toBe(ctx.user.id);
    const count = await ctx.db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`);
    expect(count.rows[0].n).toBe(1);
  });

  it('主题偏好可保存并读回，非法值被拒', async () => {
    await request(ctx.app).put('/api/me/theme').send({ themeMode: 'dark' }).expect(200);
    const me = await request(ctx.app).get('/api/me').expect(200);
    expect(me.body.user.themeMode).toBe('dark');

    const bad = await request(ctx.app).put('/api/me/theme').send({ themeMode: 'neon' });
    expect(bad.status).toBe(400);
  });

  it('主题色预设可保存并读回，默认青绿，非法值被拒（TC-42）', async () => {
    const initial = await request(ctx.app).get('/api/me').expect(200);
    expect(initial.body.user.accent).toBe('teal');

    await request(ctx.app).put('/api/me/accent').send({ accent: 'amber' }).expect(200);
    const afterAmber = await request(ctx.app).get('/api/me').expect(200);
    expect(afterAmber.body.user.accent).toBe('amber');

    await request(ctx.app).put('/api/me/accent').send({ accent: 'indigo' }).expect(200);
    const afterIndigo = await request(ctx.app).get('/api/me').expect(200);
    expect(afterIndigo.body.user.accent).toBe('indigo');

    /* 不做自由取色：任意 hex 必须被拒，否则对比度会崩 */
    const bad = await request(ctx.app).put('/api/me/accent').send({ accent: '#ff00ff' });
    expect(bad.status).toBe(400);
    const stillIndigo = await request(ctx.app).get('/api/me').expect(200);
    expect(stillIndigo.body.user.accent).toBe('indigo');
  });

  it('登录相关接口已下线', async () => {
    await request(ctx.app).get('/api/auth/me').expect(404);
    await request(ctx.app).post('/api/auth/login').send({ username: 'a', password: 'b' }).expect(404);
    await request(ctx.app).post('/api/auth/register').send({ username: 'a' }).expect(404);
  });
});
