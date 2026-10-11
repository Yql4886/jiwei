import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { EXAM_PAPERS } from '../src/content/exams.js';
import { objectiveQuestions } from '../src/content/papers.js';
import { todayString } from '../src/date.js';
import { setupTest } from './helpers.js';

describe('英语模考', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('列出四套卷（四级/六级/考研/高考）', async () => {
    const res = await request(ctx.app).get('/api/exams').expect(200);
    const types = res.body.papers.map((paper: { type: string }) => paper.type);
    expect(new Set(types)).toEqual(new Set(['cet4', 'cet6', 'kaoyan', 'gaokao']));
    for (const paper of res.body.papers) {
      expect(paper.totalQuestions).toBeGreaterThan(0);
      expect(paper.sections.length).toBe(5);
    }
  });

  it('下发试卷时不含答案、解析与范文', async () => {
    const paper = EXAM_PAPERS[0];
    const res = await request(ctx.app).get(`/api/exams/${paper.id}`).expect(200);
    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('"answer"');
    expect(raw).not.toContain('"explanation"');
    expect(raw).not.toContain('"reference"');
    expect(raw).not.toContain('"keyPoints"');
    expect(res.body.paper.totalQuestions).toBe(objectiveQuestions(paper).length);
  });

  it('全对得满分，全错得零分，解析随交卷返回', async () => {
    const paper = EXAM_PAPERS[0];
    const questions = objectiveQuestions(paper);

    const allCorrect: Record<string, number> = {};
    const allWrong: Record<string, number> = {};
    for (const question of questions) {
      allCorrect[question.id] = question.answer;
      allWrong[question.id] = (question.answer + 1) % 4;
    }

    const full = await request(ctx.app)
      .post(`/api/exams/${paper.id}/submit`)
      .send({ answers: allCorrect, durationSeconds: 600, writing: 'This is my essay.' })
      .expect(201);
    expect(full.body.attempt.correctCount).toBe(questions.length);
    expect(full.body.attempt.scorePercent).toBe(100);
    expect(full.body.review.writing.reference.length).toBeGreaterThan(50);
    expect(full.body.attempt.writing).toBe('This is my essay.');

    const zero = await request(ctx.app)
      .post(`/api/exams/${paper.id}/submit`)
      .send({ answers: allWrong })
      .expect(201);
    expect(zero.body.attempt.correctCount).toBe(0);
    expect(zero.body.attempt.detail).toHaveLength(questions.length);
    expect(zero.body.missed).toBe(questions.length);
  });

  it('成绩记录可列表可回看明细', async () => {
    const paper = EXAM_PAPERS[1];
    const questions = objectiveQuestions(paper);
    const answers: Record<string, number> = {};
    questions.forEach((question, index) => {
      answers[question.id] = index % 2 === 0 ? question.answer : (question.answer + 1) % 4;
    });

    const submitted = await request(ctx.app)
      .post(`/api/exams/${paper.id}/submit`)
      .send({ answers, durationSeconds: 900 })
      .expect(201);

    const list = await request(ctx.app).get('/api/exams/attempts').expect(200);
    expect(list.body.attempts).toHaveLength(1);
    expect(list.body.attempts[0].paperTitle).toBe(paper.title);

    const detail = await request(ctx.app)
      .get(`/api/exams/attempts/${submitted.body.attempt.id}`)
      .expect(200);
    expect(detail.body.attempt.detail).toHaveLength(questions.length);
    expect(detail.body.review.translation.reference.length).toBeGreaterThan(10);
  });

  it('交卷时可以顺带给关联习惯打卡', async () => {
    const habit = (
      await request(ctx.app)
        .post('/api/habits')
        .send({ name: '每日英语', icon: '📚', frequencyType: 'daily', weeklyTarget: 1, weekdays: [] })
        .expect(201)
    ).body.habit;
    const paper = EXAM_PAPERS[2];

    const res = await request(ctx.app)
      .post(`/api/exams/${paper.id}/submit`)
      .send({ answers: {}, habitId: habit.id, checkinDate: todayString() })
      .expect(201);
    expect(res.body.checkin.source).toBe('exam');

    const habits = await request(ctx.app).get('/api/habits').expect(200);
    const saved = habits.body.habits.find((item: { id: number }) => item.id === habit.id);
    expect(saved.stats.todayDone).toBe(true);
  });

  it('不存在的试卷返回 404', async () => {
    await request(ctx.app).get('/api/exams/nope').expect(404);
    await request(ctx.app).post('/api/exams/nope/submit').send({ answers: {} }).expect(404);
  });
});
