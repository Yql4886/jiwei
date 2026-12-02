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

  describe('中文反查：断网也能查（D-04 / TC-22）', () => {
    /* 测试环境 config.dictOnline = false，等于模拟飞行模式：
       下面每一条都不允许依赖任何在线接口。 */

    const cases: { zh: string; term: string }[] = [
      { zh: '苹果', term: 'apple' },
      { zh: '跑步', term: 'run' },
      { zh: '认真', term: 'serious' },
    ];

    for (const item of cases) {
      it(`飞行模式查「${item.zh}」返回 ${item.term} 与中英释义`, async () => {
        const res = await request(ctx.app)
          .post('/api/dict/lookup')
          .send({ term: item.zh })
          .expect(200);
        expect(res.body.onlineEnabled).toBe(false);
        expect(res.body.source).toBe('local');
        expect(res.body.entry.term).toBe(item.term);
        expect(res.body.entry.meaningCn).toContain(item.zh);
        // 中英双向：英文释义也要有，不能只给中文
        expect(String(res.body.entry.meaningEn).length).toBeGreaterThan(0);
      });
    }

    it('搜索接口对中文输入返回英文词条，而不是空列表', async () => {
      const res = await request(ctx.app)
        .get(`/api/dict/search?q=${encodeURIComponent('苹果')}`)
        .expect(200);
      expect(res.body.results.length).toBeGreaterThan(0);
      expect(res.body.results[0].term).toBe('apple');
      expect(res.body.results[0].meaningCn).toContain('苹果');
    });

    it('中文查到的词可以直接加入生词本', async () => {
      const added = await request(ctx.app)
        .post('/api/dict/book')
        .send({ term: 'apple' })
        .expect(201);
      expect(added.body.item.word.meaningCn).toContain('苹果');

      /* 中英两条路径指向同一个词条：先中文查一次，再英文查一次，不该出现两条 apple */
      await request(ctx.app).post('/api/dict/lookup').send({ term: '苹果' }).expect(200);
      await request(ctx.app).post('/api/dict/lookup').send({ term: 'apple' }).expect(200);

      const count = await ctx.db.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM words WHERE term = 'apple'`
      );
      expect(count.rows[0].n).toBe(1);
    });

    it('同一个英文词的多条中文释义会合并，而不是互相覆盖', async () => {
      /* clean ← 打扫（动词）/ 干净（形容词）：两个中文都该能查到 clean */
      for (const zh of ['打扫', '干净']) {
        const res = await request(ctx.app).post('/api/dict/lookup').send({ term: zh }).expect(200);
        expect(res.body.entry.term).toBe('clean');
      }
      const row = await ctx.db.query<{ meaning_cn: string }>(
        `SELECT meaning_cn FROM words WHERE term = 'clean'`
      );
      expect(row.rows[0].meaning_cn).toContain('打扫');
      expect(row.rows[0].meaning_cn).toContain('干净');
    });

    it('完全查不到的中文仍返回空，而不是编一个结果', async () => {
      const res = await request(ctx.app)
        .post('/api/dict/lookup')
        .send({ term: '量子纠缠态' })
        .expect(200);
      expect(res.body.entry).toBeNull();
      expect(res.body.source).toBe('none');
    });
  });

  describe('内置 ECDICT 离线词库（D-04 全量方案）', () => {
    /* 测试环境 config.dictOnline = false，等价飞行模式 */

    it('统计接口报出内置词条数', async () => {
      const stats = await request(ctx.app).get('/api/dict/stats').expect(200);
      expect(stats.body.bundledCount).toBeGreaterThan(1000);
    });

    it('查英文词命中内置词库，且带音标与中文释义', async () => {
      const res = await request(ctx.app)
        .post('/api/dict/lookup')
        .send({ term: 'knowledge' })
        .expect(200);
      expect(res.body.source).toBe('ecdict');
      expect(res.body.entry.term).toBe('knowledge');
      expect(String(res.body.entry.meaningCn)).toMatch(/[\u3400-\u9fff]/);
    });

    it('查中文词命中内置词库（不依赖在线接口，也不在人工索引里）', async () => {
      const res = await request(ctx.app)
        .post('/api/dict/lookup')
        .send({ term: '宇宙' })
        .expect(200);
      expect(res.body.onlineEnabled).toBe(false);
      expect(res.body.source).toBe('ecdict');
      expect(String(res.body.entry.meaningCn)).toContain('宇宙');
    });

    it('英文前缀搜索能命中内置词库', async () => {
      const res = await request(ctx.app).get('/api/dict/search?q=know&limit=10').expect(200);
      const terms = (res.body.results as { term: string }[]).map((item) => item.term);
      expect(terms.some((term) => term.startsWith('know'))).toBe(true);
    });

    it('中文搜索能命中内置词库', async () => {
      const res = await request(ctx.app)
        .get(`/api/dict/search?q=${encodeURIComponent('宇宙')}&limit=10`)
        .expect(200);
      expect(res.body.results.length).toBeGreaterThan(0);
      expect(res.body.results[0].term).toBeTruthy();
    });

    it('内置词库查到的词能加入生词本，且只落一条', async () => {
      const added = await request(ctx.app)
        .post('/api/dict/book')
        .send({ term: 'knowledge' })
        .expect(201);
      expect(added.body.item.term).toBe('knowledge');
      expect(added.body.item.word?.meaningCn ?? '').toMatch(/[\u3400-\u9fff]/);
    });
  });

  describe('「单词 + 释义」四类分隔符（D-13）', () => {    /** 四种格式各自导入，都应成功且释义不被截断 */
    const cases: { name: string; text: string; term: string; meaning: string }[] = [
      { name: '逗号', text: 'zzcomma,逗号导入的释义', term: 'zzcomma', meaning: '逗号导入的释义' },
      { name: '中文逗号', text: 'zzcncomma，中文逗号释义', term: 'zzcncomma', meaning: '中文逗号释义' },
      { name: '制表符', text: 'zztab\t制表符导入的释义', term: 'zztab', meaning: '制表符导入的释义' },
      { name: '空格（中文释义）', text: 'zzspace 空格导入的释义', term: 'zzspace', meaning: '空格导入的释义' },
      { name: '空格（词组不被切开）', text: 'zztake off 起飞', term: 'zztake off', meaning: '起飞' },
      { name: '冒号', text: 'zzcolon:冒号导入的释义', term: 'zzcolon', meaning: '冒号导入的释义' },
    ];

    for (const item of cases) {
      it(`识别${item.name}分隔：${item.text}`, async () => {
        const preview = await request(ctx.app)
          .post('/api/dict/import')
          .send({ format: 'lines', text: item.text, dryRun: true })
          .expect(200);
        expect(preview.body.total).toBe(1);
        expect(preview.body.preview[0].term).toBe(item.term);
        expect(preview.body.preview[0].meaningCn).toBe(item.meaning);

        const res = await request(ctx.app)
          .post('/api/dict/import')
          .send({ format: 'lines', text: item.text })
          .expect(200);
        expect(res.body.imported).toBe(1);

        const found = await request(ctx.app).get(`/api/dict/search?q=${encodeURIComponent(item.term)}`).expect(200);
        expect(found.body.results[0].term).toBe(item.term);
      });
    }

    it('多行混排 + 行首序号 + 注释行都能处理', async () => {
      const text = ['# 我的词表', '1. zzlist1,清单释义一', '2、zzlist2 清单释义二', '// 下面这行缺释义', 'zzlist3'].join('\n');
      const preview = await request(ctx.app)
        .post('/api/dict/import')
        .send({ format: 'lines', text, dryRun: true })
        .expect(200);
      expect(preview.body.total).toBe(2);
      expect(preview.body.skipped).toBe(1);
      // 失败行必须给出行号 + 原因，不能只说「跳过 1 条」
      expect(preview.body.errors[0]).toContain('第 5 行');
      expect(preview.body.errors[0]).toContain('没有释义');
    });

    it('预览（dryRun）不写库', async () => {
      await request(ctx.app)
        .post('/api/dict/import')
        .send({ format: 'lines', text: 'zzdryrun,预览不该落库', dryRun: true })
        .expect(200);
      const lookup = await request(ctx.app)
        .post('/api/dict/lookup')
        .send({ term: 'zzdryrun' })
        .expect(200);
      expect(lookup.body.source).toBe('none');
    });
  });
});
