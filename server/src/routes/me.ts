import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { publicProfile, type UserRecord } from '../user.js';

const themeSchema = z.object({
  themeMode: z.enum(['auto', 'light', 'dark']),
});

export function meRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const result = await db.query<UserRecord>(
        `SELECT id, username, theme_mode FROM users WHERE id = $1`,
        [req.user!.id]
      );
      const row = result.rows[0] ?? req.user!;
      req.user!.theme_mode = row.theme_mode;
      res.json({ user: publicProfile(row) });
    })
  );

  router.put(
    '/theme',
    asyncHandler(async (req, res) => {
      const { themeMode } = themeSchema.parse(req.body);
      await db.query(`UPDATE users SET theme_mode = $1 WHERE id = $2`, [themeMode, req.user!.id]);
      req.user!.theme_mode = themeMode;
      res.json({ themeMode });
    })
  );

  return router;
}
