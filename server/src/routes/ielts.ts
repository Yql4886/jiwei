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
import { scoreAnswers, scoreListeningPaper, listeningPaperBand } from '../scoring.js';
import { findPaper, listPapers, publicPaper } from '../content/ieltsPapers.js';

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

/**
 * 真题（页面镜像）提交：答案是**文本**，不是选项下标。
 * 允许 1–40 缺答（当作答错），但必须至少答一题，否则判分没有意义。
 */
const paperSubmitSchema = z.object({
  answers: z.record(z.string().trim().max(120)).default({}),
  durationSeconds: z.number().int().min(0).max(24 * 3600).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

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

      /* 真题（页面镜像）的记录：没有结构化题目，回传试卷信息 + 文本判分明细 */
      const paper = findPaper(row.paper_id);
      if (paper) {
        res.json({
          attempt: toAttempt(row, true),
          reviewQuestions: [],
          paper: publicPaper(paper.paper),
        });
        return;
      }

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

  /* ---------------- 真题（页面镜像，方案 B） ---------------- */

  router.get(
    '/listening/papers',
    asyncHandler(async (_req, res) => {
      res.json({ papers: listPapers() });
    })
  );

  router.get(
    '/listening/paper/:id',
    asyncHandler(async (req, res) => {
      const found = findPaper(String(req.params.id));
      if (!found) {
        res.status(404).json({ error: '这套真题还没导入' });
        return;
      }
      res.json({ paper: publicPaper(found.paper) });
    })
  );

  router.post(
    '/listening/paper/:id/submit',
    asyncHandler(async (req, res) => {
      const found = findPaper(String(req.params.id));
      if (!found) {
        res.status(404).json({ error: '这套真题还没导入' });
        return;
      }
      const { paper, answers } = found;
      const body = paperSubmitSchema.parse(req.body);
      if (Object.values(body.answers).every((value) => !value.trim())) {
        res.status(400).json({ error: '至少先答一题再提交' });
        return;
      }

      /* 练习模式（决定 1 的 C 层）：没有可靠答案的书照样能交卷，
         但**不判分、不给对错**，只记录"做了这套"并回显作答。
         硬规则：answerSource 是 draft 的永远不置 scored —— 草稿只用来减少打字。 */
      if (!answers || !paper.scored) {
        const items = Object.entries(body.answers)
          .filter(([, value]) => value.trim().length > 0)
          .map(([no, yours]) => ({
            no: Number(no),
            answers: [] as string[],
            yours: yours.trim(),
            correct: false,
            nearMiss: false,
          }))
          .sort((a, b) => a.no - b.no);

        const inserted = await insertAttempt(db, {
          userId: req.user!.id,
          kind: 'ielts-listening',
          paperId: paper.id,
          paperTitle: paper.title,
          totalQuestions: paper.questionCount,
          correctCount: 0,
          scorePercent: 0,
          band: null,
          durationSeconds: body.durationSeconds,
          detail: items,
        });
        const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');
        res.status(201).json({
          attempt: toAttempt(inserted, true),
          checkin,
          band: null,
          practice: true,
          score: null,
          result: items,
        });
        return;
      }

      const scored = scoreListeningPaper(answers.answers, answers.eitherOrder, body.answers);
      const band = listeningPaperBand(scored.correct, scored.total);

      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'ielts-listening',
        paperId: paper.id,
        paperTitle: paper.title,
        totalQuestions: scored.total,
        correctCount: scored.correct,
        scorePercent: scored.scorePercent,
        band,
        durationSeconds: body.durationSeconds,
        detail: scored.items,
      });
      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');

      res.status(201).json({
        attempt: toAttempt(inserted, true),
        checkin,
        band,
        score: {
          correct: scored.correct,
          total: scored.total,
          scorePercent: scored.scorePercent,
        },
        result: scored.items,
      });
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
