import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createInAppBackend, type InAppBackend } from '../src/inapp/backend.js';

/**
 * App 内后端回归：express-shim + **真实的 47 条路由 handlers** + PGlite（内存库）。
 *
 * 这组用例的价值：不需要浏览器就能证明「打包成手机 App 后，业务接口仍然可用」——
 * 因为 App 内跑的就是这一套（WebView 里只是把 PGlite 换成 IndexedDB 持久化）。
 */
describe('App 内后端（express-shim + 真实路由 + PGlite）', () => {
  let backend: InAppBackend;

  beforeAll(async () => {
    backend = await createInAppBackend();
  });

  afterAll(async () => {
    await backend.close();
  });

  it('健康检查可用（挂载在 /api/healthz）', async () => {
    const res = await backend.request('GET', '/api/healthz');
    expect(res.status).toBe(200);
    expect((res.body as { ok: boolean; db: string }).ok).toBe(true);
    expect((res.body as { db: string }).db).toBe('up');
  });

  it('挂载在 /api 上的 withUser 中间件先跑（req.user 可用）', async () => {
    const res = await backend.request('GET', '/api/me');
    expect(res.status).toBe(200);
    expect((res.body as { user: { username: string } }).user.username).toBe(backend.user.username);
  });

  it('习惯：创建 → 列表 → 路径参数删除', async () => {
    const created = await backend.request('POST', '/api/habits', { name: 'App 内测试', icon: '📱' });
    expect(created.status).toBe(201);
    const id = (created.body as { habit: { id: number } }).habit.id;
    expect(typeof id).toBe('number');

    const list = await backend.request('GET', '/api/habits');
    expect(list.status).toBe(200);
    const habits = (list.body as { habits: { id: number }[] }).habits;
    expect(habits.some((habit) => habit.id === id)).toBe(true);

    const removed = await backend.request('DELETE', `/api/habits/${id}`);
    expect(removed.status).toBe(200);
  });

  it('查询串按 Express 语义解析', async () => {
    const res = await backend.request('GET', '/api/dict/search?q=a&limit=3');
    expect(res.status).toBe(200);
    expect(Array.isArray((res.body as { results: unknown[] }).results)).toBe(true);
  });

  it('router.use 形态的中间件生效（词典种子灌入）', async () => {
    await backend.request('GET', '/api/dict/search?q=apple');
    const stats = await backend.request('GET', '/api/dict/stats');
    expect(stats.status).toBe(200);
    expect((stats.body as { wordCount: number }).wordCount).toBeGreaterThan(0);
  });

  it('zod 校验失败 → 400，且文案与电脑端一致', async () => {
    const res = await backend.request('POST', '/api/habits', { name: '' });
    expect(res.status).toBe(400);
    expect(String((res.body as { error: string }).error)).toContain('名称不能为空');
  });

  it('资源不存在 → 404', async () => {
    const res = await backend.request('GET', '/api/runs/999999');
    expect(res.status).toBe(404);
  });

  it('未知接口 → 404（而不是静默成功）', async () => {
    const res = await backend.request('GET', '/api/not-exist');
    expect(res.status).toBe(404);
  });

  it('JSON 字符串请求体也能被解析（与 fetch 的 body 形态一致）', async () => {
    const res = await backend.request('POST', '/api/habits', JSON.stringify({ name: '字符串体' }));
    expect(res.status).toBe(201);
  });

  it('跑步保存链路可用（App 内轨迹入库）', async () => {
    const res = await backend.request('POST', '/api/runs', {
      kind: 'outdoor',
      planId: 'free',
      startedAt: '2026-10-11T06:00:00.000Z',
      endedAt: '2026-10-11T06:30:00.000Z',
      durationSeconds: 1800,
      distanceMeters: 5000,
      calories: 320,
      habitId: null,
      points: [{ lat: 31.2, lon: 121.4, t: '2026-10-11T06:00:00.000Z' }],
      splits: [{ seq: 1, distanceMeters: 1000, durationSeconds: 360 }],
    });
    expect(res.status).toBe(201);
    const id = (res.body as { run: { id: number } }).run.id;
    const detail = await backend.request('GET', `/api/runs/${id}`);
    expect(detail.status).toBe(200);
    expect((res.body as { run: { distanceMeters: number } }).run.distanceMeters).toBe(5000);
    await backend.request('DELETE', `/api/runs/${id}`);
  });
});
