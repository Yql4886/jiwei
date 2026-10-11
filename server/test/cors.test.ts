import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMemoryDb } from '../src/db.js';
import { resolveLocalUser } from '../src/user.js';

/**
 * App 壳（Capacitor）跨域放行。
 *
 * 背景：打包形态下页面 origin 是 `https://localhost`（Android）/`capacitor://localhost`（iOS），
 * 服务端在 `http://127.0.0.1:<port>`，两者不同源 —— 没有 CORS 响应头 WebView 会丢弃整个响应。
 * 而浏览器/单端口形态不需要 CORS，所以默认必须是「不挂中间件」。
 */

async function makeApp(corsOrigins?: string[]) {
  const db = await createMemoryDb();
  const user = await resolveLocalUser(db);
  return createApp(db, user, corsOrigins === undefined ? {} : { corsOrigins });
}

describe('App 壳跨域（CORS）', () => {
  it('默认不发送任何 CORS 头（浏览器/单端口行为不变）', async () => {
    const app = await makeApp([]);
    const res = await request(app).get('/api/healthz').set('Origin', 'https://localhost');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('白名单内的来源回显 Origin，并带 Vary', async () => {
    const app = await makeApp(['https://localhost']);
    const res = await request(app).get('/api/healthz').set('Origin', 'https://localhost');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://localhost');
    expect(res.headers.vary).toContain('Origin');
  });

  it('白名单外的来源不发允许头（由浏览器/WebView 拦下）', async () => {
    const app = await makeApp(['https://localhost']);
    const res = await request(app).get('/api/healthz').set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('预检 OPTIONS 返回 204 且声明方法与允许头', async () => {
    const app = await makeApp(['https://localhost']);
    const res = await request(app)
      .options('/api/habits')
      .set('Origin', 'https://localhost')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://localhost');
    expect(res.headers['access-control-allow-methods']).toContain('POST');
    expect(res.headers['access-control-allow-headers']).toContain('Content-Type');
  });

  it('放行后接口仍可正常读写（跨域不是只过预检）', async () => {
    const app = await makeApp(['https://localhost']);
    const created = await request(app)
      .post('/api/habits')
      .set('Origin', 'https://localhost')
      .send({ name: '跨域用例', icon: '🌱', frequencyType: 'daily' });
    expect(created.status).toBe(201);
    expect(created.headers['access-control-allow-origin']).toBe('https://localhost');

    const list = await request(app).get('/api/habits').set('Origin', 'https://localhost');
    expect(list.status).toBe(200);
    expect(list.body.habits).toHaveLength(1);
  });
});
