import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { setupTest } from './helpers.js';

/**
 * 练习模式（决定 1 的 C 层）：没有可靠答案的书也能交卷，但**不判分**。
 *
 * 这里用 mock 顶掉生成的题库，塞一套 `scored:false` 的卷子 ——
 * 真实题库里目前只有剑 14（4 套全 scored），
 * 所以练习模式必须单独立一个用例，不能靠"顺手"验证。
 */
vi.mock('../src/content/ieltsPapers.generated.js', () => ({
  IELTS_PAPERS: [
    {
      paper: {
        id: 'book-99-test-1',
        book: 99,
        test: 1,
        title: '练习卷（无答案）',
        pages: [{ page: 1, file: 'p1.jpg' }],
        sections: { '1': [1] },
        questionCount: 40,
        answerSource: 'none',
        scored: false,
      },
      answers: null,
    },
  ],
}));

describe('真题练习模式（scored:false）', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('能交卷，但不判分、不给对错', async () => {
    const res = await request(ctx.app)
      .post('/api/ielts/listening/paper/book-99-test-1/submit')
      .send({ answers: { '1': 'whatever', '2': 'B' }, durationSeconds: 600 })
      .expect(201);

    expect(res.body.practice).toBe(true);
    expect(res.body.band).toBeNull();
    expect(res.body.score).toBeNull();
    expect(res.body.result).toHaveLength(2);
    for (const item of res.body.result as { correct: boolean; answers: string[] }[]) {
      expect(item.correct).toBe(false);
      expect(item.answers).toEqual([]);
    }
    /* 记录照样写进去，今日页/统计页能看到"今天做了一套真题" */
    expect(res.body.attempt.kind).toBe('ielts-listening');
    expect(res.body.attempt.paperId).toBe('book-99-test-1');
    expect(res.body.attempt.totalQuestions).toBe(40);
  });

  it('一题没答仍然拒绝', async () => {
    const res = await request(ctx.app)
      .post('/api/ielts/listening/paper/book-99-test-1/submit')
      .send({ answers: {} });
    expect(res.status).toBe(400);
  });
});
