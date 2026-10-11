import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { maybeCheckin } from '../checkin.js';
import { insertAttempt, listAttempts, getAttempt, deleteAttempt, toAttempt } from '../attempts.js';
import { EXAM_PAPERS } from '../content/exams.js';
import {
  countSectionQuestions,
  examQuestionDetails,
  findPaper,
  objectiveQuestions,
  paperReview,
  publicPaper,
} from '../content/papers.js';
import { scoreAnswers } from '../scoring.js';

const submitSchema = z.object({
  answers: z.record(z.number().int().min(0).max(20)).default({}),
  writing: z.string().max(20000).default(''),
  durationSeconds: z.number().int().min(0).max(24 * 3600).default(0),
  habitId: z.number().int().nullable().optional(),
  checkinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export function examsRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      res.json({
        papers: EXAM_PAPERS.map((paper) => ({
          id: paper.id,
          type: paper.type,
          title: paper.title,
          durationMinutes: paper.durationMinutes,
          totalQuestions: objectiveQuestions(paper).length,
          sections: countSectionQuestions(paper),
        })),
      });
    })
  );

  router.get(
    '/attempts',
    asyncHandler(async (req, res) => {
      const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
      const rows = await listAttempts(db, req.user!.id, ['english'], limit);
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
      const paper = findPaper(row.paper_id);
      res.json({
        attempt: toAttempt(row, true),
        review: paper ? paperReview(paper) : null,
        questions: paper ? examQuestionDetails(paper) : [],
      });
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
    '/:paperId',
    asyncHandler(async (req, res) => {
      const paper = findPaper(String(req.params.paperId));
      if (!paper) {
        res.status(404).json({ error: '试卷不存在' });
        return;
      }
      res.json({ paper: publicPaper(paper) });
    })
  );

  router.post(
    '/:paperId/submit',
    asyncHandler(async (req, res) => {
      const paper = findPaper(String(req.params.paperId));
      if (!paper) {
        res.status(404).json({ error: '试卷不存在' });
        return;
      }
      const body = submitSchema.parse(req.body);
      const questions = objectiveQuestions(paper);
      const scored = scoreAnswers(questions, body.answers);

      const inserted = await insertAttempt(db, {
        userId: req.user!.id,
        kind: 'english',
        paperId: paper.id,
        paperTitle: paper.title,
        totalQuestions: scored.total,
        correctCount: scored.correct,
        scorePercent: scored.scorePercent,
        durationSeconds: body.durationSeconds,
        writing: body.writing,
        detail: scored.detail,
      });

      const checkin = await maybeCheckin(db, req.user!.id, body.habitId, body.checkinDate, 'exam');

      res.status(201).json({
        attempt: toAttempt(inserted, true),
        checkin,
        review: paperReview(paper),
        missed: scored.detail.filter((item) => item.yours !== null && !item.correct).length,
        unanswered: scored.detail.filter((item) => item.yours === null).length,
      });
    })
  );

  return router;
}
