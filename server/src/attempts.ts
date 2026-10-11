import type { Db, DbRow } from './db.js';

export type AttemptKind =
  | 'english'
  | 'ielts-reading'
  | 'ielts-listening'
  | 'ielts-writing'
  | 'ielts-speaking';

export interface AttemptRow extends DbRow {
  id: string;
  kind: string;
  paper_id: string;
  paper_title: string;
  total_questions: number;
  correct_count: number;
  score_percent: number;
  band: number | null;
  duration_seconds: number;
  writing: string;
  detail: string;
  created_at: string;
  habit_id: string | null;
}

export const ATTEMPT_COLUMNS = `id, kind, paper_id, paper_title, total_questions, correct_count,
  score_percent, band, duration_seconds, writing, detail, created_at, habit_id`;

export function toAttempt(row: AttemptRow, withDetail: boolean) {
  const base = {
    id: Number(row.id),
    kind: row.kind,
    paperId: row.paper_id,
    paperTitle: row.paper_title,
    totalQuestions: row.total_questions,
    correctCount: row.correct_count,
    scorePercent: row.score_percent,
    band: row.band === null ? null : Number(row.band),
    durationSeconds: row.duration_seconds,
    writing: row.writing,
    createdAt: row.created_at,
    habitId: row.habit_id ? Number(row.habit_id) : null,
  };
  if (!withDetail) return base;
  let detail: unknown = [];
  try {
    detail = JSON.parse(row.detail) as unknown;
  } catch {
    detail = [];
  }
  return { ...base, detail };
}

export interface InsertAttemptInput {
  userId: string;
  kind: AttemptKind;
  paperId: string;
  paperTitle: string;
  totalQuestions?: number;
  correctCount?: number;
  scorePercent?: number;
  band?: number | null;
  durationSeconds?: number;
  writing?: string;
  detail?: unknown;
  habitId?: number | null;
}

export async function insertAttempt(db: Db, input: InsertAttemptInput): Promise<AttemptRow> {
  const inserted = await db.query<AttemptRow>(
    `INSERT INTO exam_attempts
       (user_id, kind, paper_id, paper_title, total_questions, correct_count, score_percent,
        band, duration_seconds, writing, detail, habit_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING ${ATTEMPT_COLUMNS}`,
    [
      input.userId,
      input.kind,
      input.paperId,
      input.paperTitle,
      input.totalQuestions ?? 0,
      input.correctCount ?? 0,
      input.scorePercent ?? 0,
      input.band ?? null,
      input.durationSeconds ?? 0,
      input.writing ?? '',
      JSON.stringify(input.detail ?? []),
      input.habitId ?? null,
    ]
  );
  return inserted.rows[0];
}

export async function listAttempts(
  db: Db,
  userId: string,
  kinds: AttemptKind[],
  limit: number
): Promise<AttemptRow[]> {
  const placeholders = kinds.map((_, index) => `$${index + 3}`).join(', ');
  const rows = await db.query<AttemptRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM exam_attempts
     WHERE user_id = $1 AND kind IN (${placeholders})
     ORDER BY created_at DESC LIMIT $2`,
    [userId, limit, ...kinds]
  );
  return rows.rows;
}

export async function getAttempt(db: Db, userId: string, id: number): Promise<AttemptRow | null> {
  const rows = await db.query<AttemptRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM exam_attempts WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return rows.rows[0] ?? null;
}

export async function deleteAttempt(db: Db, userId: string, id: number): Promise<boolean> {
  const rows = await db.query(
    `DELETE FROM exam_attempts WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, userId]
  );
  return Boolean(rows.rows[0]);
}
