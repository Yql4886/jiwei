import { Router } from 'express';
import type { Db, DbRow } from '../db.js';
import { asyncHandler } from '../middleware.js';

export function templatesRouter(db: Db): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const result = await db.query<DbRow>(
        `SELECT id, name, icon, frequency_type, weekly_target, weekdays, description
         FROM templates ORDER BY id ASC`
      );
      res.json({
        templates: result.rows.map((t) => ({
          id: Number(t.id),
          name: t.name,
          icon: t.icon,
          frequencyType: t.frequency_type,
          weeklyTarget: t.weekly_target,
          weekdays: JSON.parse(String(t.weekdays)) as number[],
          description: t.description,
        })),
      });
    })
  );

  return router;
}

