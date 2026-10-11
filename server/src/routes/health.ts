import { Router } from 'express';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';

export function healthRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      await db.query(`SELECT 1`);
      res.json({ ok: true, db: 'up' });
    })
  );

  return router;
}

