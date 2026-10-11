import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { SEED_WORDS } from '../src/content/words.js';
import { setupTest } from './helpers.js';

describe('英语词典', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('首次使用时自动灌入内置词库', async () => {
    const stats = await request(ctx.app).get('/api/dict/stats').expect(200);
    expect(stats.body.wordCount).toBe(SEED_WORDS.length);
    expect(stats.body.bookCount).toBe(0);
    // 测试环境关闭联网兜底，避免用例依赖网络
    expect(stats.body.onlineEnabled).toBe(false);
  });

  it('查得到内置词，并记入查询历史', async () => {
    const sample = SEED_WORDS[0];
    const res = await request(ctx.app).post('/api/dict/lookup').send({ term: sample.term }).expect(200);
    expect(res.body.source).toBe('local');
    expect(res.body.entry.term).toBe(sample.term);
    expect(res.body.entry.meaningCn.length).toBeGreaterThan(0);
    expect(res.body.entry.phonetic.length).toBeGreaterThan(0);

    const history = await request(ctx.app).get('/api/dict/history').expect(200);
    expect(history.body.items[0].term).toBe(sample.term);
    expect(history.body.items[0].source).toBe('local');
  });

  it('查不到且未开联网时返回空结果', async () => {
    const res = await request(ctx.app)
      .post('/api/dict/lookup')
      .send({ term: 'zzzznotaword' })
      .expect(200);
    expect(res.body.entry).toBeNull();
    expect(res.body.source).toBe('none');
  });

  it('前缀搜索能命中内置词', async () => {
    const prefix = SEED_WORDS[0].term.slice(0, 3);
    const res = await request(ctx.app).get(`/api/dict/search?q=${prefix}`).expect(200);
    expect(res.body.results.length).toBeGreaterThan(0);
  });

  it('生词本：加入、调整掌握度、移除', async () => {
    const term = SEED_WORDS[1].term;
    const added = await request(ctx.app).post('/api/dict/book').send({ term }).expect(201);
    expect(added.body.item.term).toBe(term);
    expect(added.body.item.word.meaningCn.length).toBeGreaterThan(0);

    const list = await request(ctx.app).get('/api/dict/book').expect(200);
    expect(list.body.items).toHaveLength(1);

    const updated = await request(ctx.app)
      .patch(`/api/dict/book/${added.body.item.id}`)
      .send({ mastery: 2, note: '易混' })
      .expect(200);
    expect(updated.body.item.mastery).toBe(2);
    expect(updated.body.item.note).toBe('易混');

    const stats = await request(ctx.app).get('/api/dict/stats').expect(200);
    expect(stats.body.masteryCounts[2]).toBe(1);

    await request(ctx.app).delete(`/api/dict/book/${added.body.item.id}`).expect(200);
    const after = await request(ctx.app).get('/api/dict/book').expect(200);
    expect(after.body.items).toHaveLength(0);
  });

  it('导入 JSON 词条后可以查到（ECDICT 风格字段也认）', async () => {
    const res = await request(ctx.app)
      .post('/api/dict/import')
      .send({
        format: 'json',
        text: JSON.stringify([
          { word: 'zzimported', phonetic: '/z/', translation: '导入进来的词', definition: 'a test word' },
        ]),
      })
      .expect(200);
    expect(res.body.imported).toBe(1);

    const lookup = await request(ctx.app)
      .post('/api/dict/lookup')
      .send({ term: 'zzimported' })
      .expect(200);
    expect(lookup.body.source).toBe('local');
    expect(lookup.body.entry.meaningCn).toBe('导入进来的词');
  });

  it('导入 CSV（带表头）后可以查到', async () => {
    const csv = ['term,phonetic,pos,meaningCn,example,tags', 'zzcsv,/k/,n.,表格导入词,An example.,cet4;ielts'].join('\n');
    const res = await request(ctx.app).post('/api/dict/import').send({ format: 'csv', text: csv }).expect(200);
    expect(res.body.imported).toBe(1);

    const lookup = await request(ctx.app).post('/api/dict/lookup').send({ term: 'zzcsv' }).expect(200);
    expect(lookup.body.entry.meaningCn).toBe('表格导入词');
    expect(lookup.body.entry.tags).toEqual(['cet4', 'ielts']);
  });

  it('导入内容为空时返回 400', async () => {
    const res = await request(ctx.app).post('/api/dict/import').send({ format: 'json', text: '[]' });
    expect(res.status).toBe(400);
  });
});
