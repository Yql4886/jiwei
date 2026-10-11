import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { maybeCheckin } from '../checkin.js';
import { getAttempt, insertAttempt, listAttempts, deleteAttempt, toAttempt } from '../attempts.js';
import {
  findListeningTest,
  findReadingTest,
  listeningBand,
  listeningQuestionDetails,
  listeningQuestions,
  publicListeningTest,
  publicReadingTest,
  readingBand,
  readingQuestionDetails,
  readingQuestions,
  speakingTest,
  writingTest,
} from '../content/papers.js';
import { scoreAnswers } from '../scoring.js';

const objectiveSubmitSchema = z.object({
  answers: z.record(z.number().int().min(0).max(20)).default({}),
  durationSeconds: z.number().int().min(0).max(24 * 3600).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const writingSubmitSchema = z.object({
  taskId: z.string().trim().max(60),
  part: z.union([z.literal(1), z.literal(2)]),
  text: z.string().max(20000).default(''),
  durationSeconds: z.number().int().min(0).max(24 * 3600).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const speakingSubmitSchema = z.object({
  cueCardId: z.string().trim().max(60).default(''),
  durationSeconds: z.number().int().min(0).max(24 * 3600).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const IELTS_KINDS = [
  'ielts-reading',
  'ielts-listening',
  'ielts-writing',
  'ielts-speaking',
] as const;

export function ieltsRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const reading = findReadingTest();
      const listening = findListeningTest();
      const writing = writingTest();
      const speaking = speakingTest();
      res.json({
        reading: {
          id: reading.id,
          title: reading.title,
          durationMinutes: reading.durationMinutes,
          note: reading.note,
          passageCount: reading.passages.length,
          questionCount: readingQuestions(reading).length,
        },
        listening: {
          id: listening.id,
          title: listening.title,
          durationMinutes: listening.durationMinutes,
          note: listening.note,
          sectionCount: listening.sections.length,
          questionCount: listeningQuestions(listening).length,
        },
        writing: {
          id: writing.id,
          title: writing.title,
          tasks: writing.tasks.map((task) => ({
            id: task.id,
            part: task.part,
            minutes: task.minutes,
            minWords: task.minWords,
          })),
        },
        speaking: {
          id: speaking.id,
          title: speaking.title,
          part1Topics: speaking.part1.length,
          part2Cards: speaking.part2.length,
          part3Topics: speaking.part3.length,
        },
      });
    })
  );

  router.get(
    '/attempts',
    asyncHandler(async (req, res) => {
      const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
      const rows = await listAttempts(db, req.user!.id, [...IELTS_KINDS], limit);
      res.json({ attempts: rows.map((row) => toAttempt(row, false)) });
    })
  );

  router.get(
    '/attempts/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const row = await getAttempt(db, req.user!.id, id);
      if (!row) {
        res.status(404).json({ error: '记录不存在' });
        return;
      }
      const reading = findReadingTest();
      const listening = findListeningTest();
      const questions =
        row.kind === 'ielts-reading'
          ? readingQuestionDetails(reading)
          : row.kind === 'ielts-listening'
            ? listeningQuestionDetails(listening)
            : [];
      res.json({ attempt: toAttempt(row, true), reviewQuestions: questions });
    })
  );

  router.delete(
    '/attempts/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const removed = await deleteAttempt(db, req.user!.id, id);
      if (!removed) {
        res.status(404).json({ error: '记录不存在' });
        return;
      }
      res.json({ message: '已删除' });
    })
  );

  router.get(
    '/reading',
    asyncHandler(async (_req, res) => {
      res.json({ test: publicReadingTest(findReadingTest()) });
    })
  );

  router.post(
    '/reading/submit',
    asyncHandler(async (req, res) => {
      const body = objectiveSubmitSchema.parse(req.body);
      const test = findReadingTest();
      const scored = scoreAnswers(readingQuestions(test), body.answers);
      const band = readingBand(scored.correct, scored.total);

      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'ielts-reading',
        paperId: test.id,
        paperTitle: test.title,
        totalQuestions: scored.total,
        correctCount: scored.correct,
        scorePercent: scored.scorePercent,
        band,
        durationSeconds: body.durationSeconds,
        detail: scored.detail,
      });
      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');

      res.status(201).json({ attempt: toAttempt(inserted, true), checkin, band });
    })
  );

  router.get(
    '/listening',
    asyncHandler(async (_req, res) => {
      res.json({ test: publicListeningTest(findListeningTest()) });
    })
  );

  router.post(
    '/listening/submit',
    asyncHandler(async (req, res) => {
      const body = objectiveSubmitSchema.parse(req.body);
      const test = findListeningTest();
      const scored = scoreAnswers(listeningQuestions(test), body.answers);
      const band = listeningBand(scored.correct, scored.total);

      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'ielts-listening',
        paperId: test.id,
        paperTitle: test.title,
        totalQuestions: scored.total,
        correctCount: scored.correct,
        scorePercent: scored.scorePercent,
        band,
        durationSeconds: body.durationSeconds,
        detail: scored.detail,
      });
      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');

      res.status(201).json({ attempt: toAttempt(inserted, true), checkin, band });
    })
  );

  router.get(
    '/writing',
    asyncHandler(async (_req, res) => {
      res.json({ test: writingTest() });
    })
  );

  router.post(
    '/writing/attempt',
    asyncHandler(async (req, res) => {
      const body = writingSubmitSchema.parse(req.body);
      const words = body.text.trim() ? body.text.trim().split(/\s+/).length : 0;
      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'ielts-writing',
        paperId: body.taskId,
        paperTitle: `雅思写作 Task ${body.part}`,
        durationSeconds: body.durationSeconds,
        writing: body.text,
      });
      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');
      res.status(201).json({ attempt: toAttempt(inserted, true), checkin, words });
    })
  );

  router.get(
    '/speaking',
    asyncHandler(async (_req, res) => {
      res.json({ test: speakingTest() });
    })
  );

  router.post(
    '/speaking/attempt',
    asyncHandler(async (req, res) => {
      const body = speakingSubmitSchema.parse(req.body);
      const test = speakingTest();
      const card = test.part2.find((item) => item.id === body.cueCardId);
      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'ielts-speaking',
        paperId: body.cueCardId || test.id,
        paperTitle: card ? `雅思口语 · ${card.cueCard}` : '雅思口语练习',
        durationSeconds: body.durationSeconds,
      });
      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');
      res.status(201).json({ attempt: toAttempt(inserted, true), checkin });
    })
  );

  return router;
}
