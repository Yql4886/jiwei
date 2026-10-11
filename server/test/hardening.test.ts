import { describe, expect, it } from 'vitest';
import { agent, setupTest } from './helpers.js';

/**
 * 针对《测试方案与用例-最终版》里已确证缺陷面的加固回归：
 * - TC-DIC-027：LIKE 通配符未转义会匹配全库
 * - TC-DIC-024 / TC-RISK-024：导入上限自相矛盾（256kb 把 4MB 分支挡死）
 * - TC-RISK-013：请求体上限是第一道 DoS 闸门，不能在别的接口被放大
 * - TC-RISK-026：提醒开关与时间字段的空值组合会让习惯静默永不触发
 */
describe('输入与边界加固', () => {
  it('词典搜索把 % 与 _ 当普通字符，不再匹配整个词库', async () => {
    const ctx = await setupTest();
    const api = agent(ctx);

    // 触发种子词库灌入
    const seeded = await api.get('/api/dict/search?q=a').expect(200);
    expect(Array.isArray(seeded.body.results)).toBe(true);
    expect(seeded.body.results.length).toBeGreaterThan(0);

    const percent = await api.get('/api/dict/search?q=%25').expect(200);
    expect(percent.body.results).toEqual([]);

    const underscore = await api.get('/api/dict/search?q=_').expect(200);
    expect(underscore.body.results).toEqual([]);
  });

  it('非导入接口仍然把请求体限制在 256kb', async () => {
    const ctx = await setupTest();
    const api = agent(ctx);

    const res = await api.post('/api/dict/book').send({ term: 'x'.repeat(400_000) });

    expect(res.status).toBe(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
    expect(res.body.error).toContain('请求体过大');
  });

  it('导入接口放宽到更大上限：300KB 文本能走到业务校验，而不是被 body 上限拦掉', async () => {
    const ctx = await setupTest();
    const api = agent(ctx);

    const res = await api
      .post('/api/dict/import')
      .send({ format: 'json', text: `not-valid-${'x'.repeat(300_000)}` });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('没有解析到有效词条');
  });

  it('开启提醒却没给时间会被拒绝，避免习惯静默永不触发', async () => {
    const ctx = await setupTest();
    const api = agent(ctx);

    const res = await api.post('/api/habits').send({ name: '喝水', reminderEnabled: true });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('提醒时间');

    // 给了时间就应该成功
    const ok = await api
      .post('/api/habits')
      .send({ name: '喝水', reminderEnabled: true, reminderTime: '09:00' });
    expect(ok.status).toBe(201);
  });

  it('关闭提醒时允许时间为空', async () => {
    const ctx = await setupTest();
    const api = agent(ctx);

    const res = await api
      .post('/api/habits')
      .send({ name: '冥想', reminderEnabled: false, reminderTime: null });

    expect(res.status).toBe(201);
  });
});
