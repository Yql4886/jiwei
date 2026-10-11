import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { listeningQuestions, readingQuestions } from '../src/content/papers.js';
import { IELTS_LISTENING, IELTS_READING } from '../src/content/ieltsReading.js';
import { IELTS_SPEAKING, IELTS_WRITING } from '../src/content/ieltsWritingSpeaking.js';
import { setupTest } from './helpers.js';

function allCorrect(questions: { id: string; answer: number }[]) {
  const answers: Record<string, number> = {};
  for (const question of questions) answers[question.id] = question.answer;
  return answers;
}

function allWrong(questions: { id: string; answer: number }[]) {
  const answers: Record<string, number> = {};
  for (const question of questions) answers[question.id] = (question.answer + 1) % 4;
  return answers;
}

describe('雅思模考', () => {
  let ctx: Awaited<ReturnType<typeof setupTest>>;

  beforeEach(async () => {
    ctx = await setupTest();
  });

  it('概览给出四科题量', async () => {
    const res = await request(ctx.app).get('/api/ielts').expect(200);
    expect(res.body.reading.questionCount).toBe(readingQuestions(IELTS_READING).length);
    expect(res.body.reading.passageCount).toBe(3);
    expect(res.body.listening.questionCount).toBe(listeningQuestions(IELTS_LISTENING).length);
    expect(res.body.writing.tasks).toHaveLength(2);
    expect(res.body.speaking.part2Cards).toBe(IELTS_SPEAKING.part2.length);
  });

  it('阅读下发不含答案，全对换算出 band 9', async () => {
    const paper = await request(ctx.app).get('/api/ielts/reading').expect(200);
    expect(JSON.stringify(paper.body)).not.toContain('"answer"');
    expect(paper.body.test.passages).toHaveLength(3);

    const questions = readingQuestions(IELTS_READING);
    const full = await request(ctx.app)
      .post('/api/ielts/reading/submit')
      .send({ answers: allCorrect(questions), durationSeconds: 3000 })
      .expect(201);
    expect(full.body.attempt.correctCount).toBe(questions.length);
    expect(full.body.band).toBe(9);

    const zero = await request(ctx.app)
      .post('/api/ielts/reading/submit')
      .send({ answers: allWrong(questions) })
      .expect(201);
    expect(zero.body.band).toBe(0);
    expect(zero.body.attempt.detail).toHaveLength(questions.length);
  });

  it('听力文稿版同样能判分并换算 band', async () => {
    const paper = await request(ctx.app).get('/api/ielts/listening').expect(200);
    expect(paper.body.test.sections).toHaveLength(4);
    expect(JSON.stringify(paper.body)).not.toContain('"answer"');

    const questions = listeningQuestions(IELTS_LISTENING);
    const res = await request(ctx.app)
      .post('/api/ielts/listening/submit')
      .send({ answers: allCorrect(questions), durationSeconds: 1800 })
      .expect(201);
    expect(res.body.band).toBe(9);
    expect(res.body.attempt.kind).toBe('ielts-listening');
  });

  it('写作提交会记录字数并可关联习惯打卡', async () => {
    const habit = (
      await request(ctx.app)
        .post('/api/habits')
        .send({ name: '雅思备考', icon: '📝', frequencyType: 'daily', weeklyTarget: 1, weekdays: [] })
        .expect(201)
    ).body.habit;
    const task = IELTS_WRITING.tasks[0];

    const res = await request(ctx.app)
      .post('/api/ielts/writing/attempt')
      .send({
        taskId: task.id,
        part: task.part,
        text: 'The chart illustrates the proportion of commuters using different transport modes.',
        durationSeconds: 1200,
        habitId: habit.id,
        checkinDate: new Date().toISOString().slice(0, 10),
      })
      .expect(201);
    expect(res.body.attempt.kind).toBe('ielts-writing');
    expect(res.body.words).toBeGreaterThan(5);
    expect(res.body.checkin.source).toBe('exam');
  });

  it('口语提交会记录练习，写作范文只在写作接口里给', async () => {
    const card = IELTS_SPEAKING.part2[0];
    const res = await request(ctx.app)
      .post('/api/ielts/speaking/attempt')
      .send({ cueCardId: card.id, durationSeconds: 120 })
      .expect(201);
    expect(res.body.attempt.kind).toBe('ielts-speaking');
    expect(res.body.attempt.paperTitle).toContain(card.cueCard);

    const writing = await request(ctx.app).get('/api/ielts/writing').expect(200);
    expect(writing.body.test.tasks[0].model.length).toBeGreaterThan(100);

    const attempts = await request(ctx.app).get('/api/ielts/attempts').expect(200);
    expect(attempts.body.attempts.length).toBeGreaterThanOrEqual(1);
  });
});
