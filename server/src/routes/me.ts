import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { ACCENTS, publicProfile, type UserRecord } from '../user.js';

const themeSchema = z.object({
  themeMode: z.enum(['auto', 'light', 'dark']),
});

/* TC-42：只允许 2–3 套预设，不收任意色值 ——
   自由取色会带来对比度与深色适配问题，留到后续版本。 */
const accentSchema = z.object({
  accent: z.enum(ACCENTS),
});

export function meRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const result = await db.query<UserRecord>(
        `SELECT id, username, theme_mode, accent FROM users WHERE id = $1`,
        [req.user!.id]
      );
      const row = result.rows[0] ?? req.user!;
      req.user!.theme_mode = row.theme_mode;
      req.user!.accent = row.accent ?? 'teal';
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

  router.put(
    '/accent',
    asyncHandler(async (req, res) => {
      const { accent } = accentSchema.parse(req.body);
      await db.query(`UPDATE users SET accent = $1 WHERE id = $2`, [accent, req.user!.id]);
      req.user!.accent = accent;
      res.json({ accent });
    })
  );

  return router;
}
