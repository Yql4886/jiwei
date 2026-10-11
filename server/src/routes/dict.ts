import { Router } from 'express';
import { z } from 'zod';
import type { Db, DbRow } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { config } from '../config.js';
import { ensureSeedWords } from '../content/seed.js';
import type { SeedWord } from '../content/types.js';

interface WordRow extends DbRow {
  id: string;
  term: string;
  phonetic: string;
  pos: string;
  meaning_cn: string;
  meaning_en: string;
  example: string;
  example_cn: string;
  tags: string;
  source: string;
}

interface BookRow extends DbRow {
  id: string;
  term: string;
  mastery: number;
  note: string;
  reviewed_at: string | null;
}

const WORD_COLUMNS = `id, term, phonetic, pos, meaning_cn, meaning_en, example, example_cn, tags, source`;

function parseTags(raw: string): string[] {
  try {
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) ? list.filter((tag): tag is string => typeof tag === 'string') : [];
  } catch {
    return [];
  }
}

function toWord(row: WordRow) {
  return {
    term: row.term,
    phonetic: row.phonetic,
    pos: row.pos,
    meaningCn: row.meaning_cn,
    meaningEn: row.meaning_en,
    example: row.example,
    exampleCn: row.example_cn,
    tags: parseTags(row.tags),
    source: row.source,
  };
}

function toBookItem(row: BookRow, word: ReturnType<typeof toWord> | null) {
  return {
    id: Number(row.id),
    term: row.term,
    mastery: row.mastery,
    note: row.note,
    reviewedAt: row.reviewed_at,
    word,
  };
}

function normaliseTerm(input: string): string {
  return input.trim().toLowerCase();
}

/* ---------------- 在线兜底（dictionaryapi.dev，只有英文释义） ---------------- */

interface ApiEntry {
  phonetic?: string;
  phonetics?: { text?: string }[];
  meanings?: {
    partOfSpeech?: string;
    definitions?: { definition?: string; example?: string }[];
  }[];
}

async function fetchOnline(term: string): Promise<SeedWord | null> {
  if (!config.dictOnline) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`,
      { signal: controller.signal, headers: { accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as ApiEntry[];
    const first = Array.isArray(data) ? data[0] : undefined;
    if (!first) return null;

    const phonetic = first.phonetic ?? first.phonetics?.find((item) => item.text)?.text ?? '';
    const meanings = first.meanings ?? [];
    const pos = meanings
      .map((item) => item.partOfSpeech)
      .filter((value): value is string => Boolean(value))
      .slice(0, 3)
      .join('; ');
    const definitions = meanings.flatMap((item) => item.definitions ?? []);
    const meaningEn = definitions
      .slice(0, 3)
      .map((item) => item.definition)
      .filter((value): value is string => Boolean(value))
      .join(' / ');
    if (!meaningEn) return null;
    const withExample = definitions.find((item) => item.example);

    return {
      term,
      phonetic,
      pos: pos ? `${pos}.` : '',
      meaningCn: '',
      meaningEn,
      example: withExample?.example ?? '',
      exampleCn: '',
      tags: ['online'],
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- 导入解析 ---------------- */

const CSV_COLUMNS = [
  'term',
  'phonetic',
  'pos',
  'meaningCn',
  'meaningEn',
  'example',
  'exampleCn',
  'tags',
] as const;

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function splitTags(raw: string): string[] {
  return raw
    .split(/[;|,]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function fromCsv(text: string): { words: SeedWord[]; errors: string[] } {
  const words: SeedWord[] = [];
  const errors: string[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return { words, errors: ['内容为空'] };

  const header = splitCsvLine(lines[0]).map((cell) => cell.toLowerCase());
  const isHeader = header.includes('term');
  const start = isHeader ? 1 : 0;
  const pick = (cells: string[], name: (typeof CSV_COLUMNS)[number], fallbackIndex: number) => {
    const index = isHeader ? header.indexOf(name.toLowerCase()) : fallbackIndex;
    return index >= 0 ? (cells[index] ?? '') : '';
  };

  for (let i = start; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const term = pick(cells, 'term', 0).toLowerCase();
    if (!term) {
      errors.push(`第 ${i + 1} 行没有单词`);
      continue;
    }
    words.push({
      term,
      phonetic: pick(cells, 'phonetic', 1),
      pos: pick(cells, 'pos', 2),
      meaningCn: pick(cells, 'meaningCn', 3),
      meaningEn: pick(cells, 'meaningEn', 4),
      example: pick(cells, 'example', 5),
      exampleCn: pick(cells, 'exampleCn', 6),
      tags: splitTags(pick(cells, 'tags', 7)),
    });
  }
  return { words, errors };
}

function fromJson(text: string): { words: SeedWord[]; errors: string[] } {
  const words: SeedWord[] = [];
  const errors: string[] = [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { words, errors: ['JSON 解析失败'] };
  }

  let list: unknown[] | null = null;
  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === 'object' && Array.isArray((data as { words?: unknown }).words)) {
    list = (data as { words: unknown[] }).words;
  }
  if (!list) return { words, errors: ['需要一个数组，或 {"words": [...]} 结构'] };

  list.forEach((item, index) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    const term = String(obj.term ?? obj.word ?? '')
      .trim()
      .toLowerCase();
    if (!term) {
      errors.push(`第 ${index + 1} 条缺少 term/word`);
      return;
    }
    const rawTags = obj.tags;
    words.push({
      term,
      phonetic: String(obj.phonetic ?? obj.ukphone ?? obj.usphone ?? ''),
      pos: String(obj.pos ?? obj.partOfSpeech ?? ''),
      meaningCn: String(obj.meaningCn ?? obj.translation ?? obj.meaning ?? ''),
      meaningEn: String(obj.meaningEn ?? obj.definition ?? ''),
      example: String(obj.example ?? obj.sentence ?? ''),
      exampleCn: String(obj.exampleCn ?? ''),
      tags: Array.isArray(rawTags) ? rawTags.map((tag) => String(tag)) : splitTags(String(rawTags ?? '')),
    });
  });
  return { words, errors };
}

/** 批量写入词库；导入时覆盖同名词条，内置词库只补缺 */
async function upsertWords(
  db: Db,
  words: SeedWord[],
  source: 'seed' | 'import' | 'api'
): Promise<number> {
  const CHUNK = 60;
  let written = 0;
  const conflict =
    source === 'import'
      ? `DO UPDATE SET phonetic = EXCLUDED.phonetic, pos = EXCLUDED.pos,
           meaning_cn = EXCLUDED.meaning_cn, meaning_en = EXCLUDED.meaning_en,
           example = EXCLUDED.example, example_cn = EXCLUDED.example_cn,
           tags = EXCLUDED.tags, source = 'import'`
      : 'DO NOTHING';

  for (let start = 0; start < words.length; start += CHUNK) {
    const chunk = words.slice(start, start + CHUNK);
    const values: unknown[] = [];
    const rows = chunk.map((word, index) => {
      const base = index * 9;
      values.push(
        word.term.toLowerCase(),
        word.phonetic,
        word.pos,
        word.meaningCn,
        word.meaningEn,
        word.example,
        word.exampleCn,
        JSON.stringify(word.tags),
        source
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
    });
    await db.query(
      `INSERT INTO words (term, phonetic, pos, meaning_cn, meaning_en, example, example_cn, tags, source)
       VALUES ${rows.join(', ')}
       ON CONFLICT (term) ${conflict}`,
      values
    );
    written += chunk.length;
  }
  return written;
}

async function wordsByTerm(db: Db, terms: string[]): Promise<Map<string, ReturnType<typeof toWord>>> {
  const map = new Map<string, ReturnType<typeof toWord>>();
  if (terms.length === 0) return map;
  const placeholders = terms.map((_, index) => `$${index + 1}`).join(', ');
  const rows = await db.query<WordRow>(
    `SELECT ${WORD_COLUMNS} FROM words WHERE term IN (${placeholders})`,
    terms
  );
  for (const row of rows.rows) map.set(row.term, toWord(row));
  return map;
}

export function dictRouter(db: Db): Router {
  const router = Router();

  // 所有词典接口都保证内置词库已灌入（每个库实例只灌一次）
  router.use(
    asyncHandler(async (_req, _res, next) => {
      await ensureSeedWords(db);
      next();
    })
  );

  router.get(
    '/search',
    asyncHandler(async (req, res) => {
      const query = String(req.query.q ?? '').trim().toLowerCase();
      const limit = Math.min(30, Math.max(1, Number(req.query.limit ?? 10) || 10));
      if (!query) {
        res.json({ results: [] });
        return;
      }

      // 转义 LIKE 通配符：不转义时用户输入 `%` 或 `_` 会匹配整个词库
      // （LIKE 的默认转义符就是反斜杠，这里把用户输入里的 \ % _ 全部转义）
      const like = query.replace(/[\\%_]/g, (ch) => `\\${ch}`);

      const prefix = await db.query<WordRow>(
        `SELECT ${WORD_COLUMNS} FROM words WHERE term LIKE $1
         ORDER BY length(term) ASC, term ASC LIMIT $2`,
        [`${like}%`, limit]
      );
      let rows = prefix.rows;
      if (rows.length < limit) {
        const contains = await db.query<WordRow>(
          `SELECT ${WORD_COLUMNS} FROM words WHERE term LIKE $1 AND term NOT LIKE $2
           ORDER BY length(term) ASC, term ASC LIMIT $3`,
          [`%${like}%`, `${like}%`, limit - rows.length]
        );
        rows = [...rows, ...contains.rows];
      }
      res.json({ results: rows.map(toWord) });
    })
  );

  router.post(
    '/lookup',
    asyncHandler(async (req, res) => {
      const { term } = z.object({ term: z.string().trim().min(1).max(60) }).parse(req.body);
      const key = normaliseTerm(term);

      const found = await db.query<WordRow>(`SELECT ${WORD_COLUMNS} FROM words WHERE term = $1`, [key]);
      let entry = found.rows[0] ? toWord(found.rows[0]) : null;
      let source: 'local' | 'api' | 'none' = entry ? 'local' : 'none';

      if (!entry) {
        const online = await fetchOnline(key);
        if (online) {
          await upsertWords(db, [online], 'api');
          entry = { ...online, source: 'api' };
          source = 'api';
        }
      }

      await db.query(`INSERT INTO dict_lookups (user_id, term, source) VALUES ($1, $2, $3)`, [
        req.user!.id,
        key,
        source,
      ]);

      res.json({ entry, source, onlineEnabled: config.dictOnline });
    })
  );

  router.get(
    '/history',
    asyncHandler(async (req, res) => {
      const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
      const rows = await db.query<DbRow>(
        `SELECT id, term, source, created_at FROM dict_lookups
         WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
        [req.user!.id, limit]
      );
      res.json({
        items: rows.rows.map((row) => ({
          id: Number(row.id),
          term: String(row.term),
          source: String(row.source),
          createdAt: row.created_at,
        })),
      });
    })
  );

  router.get(
    '/book',
    asyncHandler(async (req, res) => {
      const rows = await db.query<BookRow>(
        `SELECT id, term, mastery, note, reviewed_at FROM dict_book
         WHERE user_id = $1 ORDER BY created_at DESC`,
        [req.user!.id]
      );
      const dictionary = await wordsByTerm(db, rows.rows.map((row) => row.term));
      res.json({ items: rows.rows.map((row) => toBookItem(row, dictionary.get(row.term) ?? null)) });
    })
  );

  router.post(
    '/book',
    asyncHandler(async (req, res) => {
      const body = z
        .object({ term: z.string().trim().min(1).max(60), note: z.string().trim().max(200).default('') })
        .parse(req.body);
      const term = normaliseTerm(body.term);
      await db.query(
        `INSERT INTO dict_book (user_id, term, note) VALUES ($1, $2, $3)
         ON CONFLICT (user_id, term) DO NOTHING`,
        [req.user!.id, term, body.note]
      );
      const row = await db.query<BookRow>(
        `SELECT id, term, mastery, note, reviewed_at FROM dict_book WHERE user_id = $1 AND term = $2`,
        [req.user!.id, term]
      );
      const dictionary = await wordsByTerm(db, [term]);
      res.status(201).json({ item: toBookItem(row.rows[0], dictionary.get(term) ?? null) });
    })
  );

  router.patch(
    '/book/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const body = z
        .object({
          mastery: z.number().int().min(0).max(3).optional(),
          note: z.string().trim().max(200).optional(),
        })
        .parse(req.body);

      const sets: string[] = [];
      const values: unknown[] = [];
      if (body.mastery !== undefined) {
        values.push(body.mastery);
        sets.push(`mastery = $${values.length}`);
      }
      if (body.note !== undefined) {
        values.push(body.note);
        sets.push(`note = $${values.length}`);
      }
      if (sets.length === 0) {
        res.status(400).json({ error: '没有要更新的字段' });
        return;
      }
      values.push(id, req.user!.id);
      const updated = await db.query<BookRow>(
        `UPDATE dict_book SET ${sets.join(', ')}, reviewed_at = now()
         WHERE id = $${values.length - 1} AND user_id = $${values.length}
         RETURNING id, term, mastery, note, reviewed_at`,
        values
      );
      if (!updated.rows[0]) {
        res.status(404).json({ error: '生词不存在' });
        return;
      }
      const dictionary = await wordsByTerm(db, [updated.rows[0].term]);
      res.json({ item: toBookItem(updated.rows[0], dictionary.get(updated.rows[0].term) ?? null) });
    })
  );

  router.delete(
    '/book/:id',
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const result = await db.query(
        `DELETE FROM dict_book WHERE id = $1 AND user_id = $2 RETURNING id`,
        [id, req.user!.id]
      );
      if (!result.rows[0]) {
        res.status(404).json({ error: '生词不存在' });
        return;
      }
      res.json({ message: '已移除' });
    })
  );

  router.post(
    '/import',
    asyncHandler(async (req, res) => {
      const body = z
        .object({
          format: z.enum(['csv', 'json']),
          text: z.string().min(1).max(4_000_000),
        })
        .parse(req.body);
      const parsed = body.format === 'csv' ? fromCsv(body.text) : fromJson(body.text);
      if (parsed.words.length === 0) {
        res.status(400).json({ error: '没有解析到有效词条', errors: parsed.errors.slice(0, 10) });
        return;
      }
      const imported = await upsertWords(db, parsed.words, 'import');
      res.json({
        imported,
        skipped: parsed.errors.length,
        errors: parsed.errors.slice(0, 10),
      });
    })
  );

  router.get(
    '/stats',
    asyncHandler(async (req, res) => {
      const words = await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM words`);
      const book = await db.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM dict_book WHERE user_id = $1`,
        [req.user!.id]
      );
      const mastery = await db.query<{ mastery: number; n: number }>(
        `SELECT mastery, COUNT(*)::int AS n FROM dict_book WHERE user_id = $1 GROUP BY mastery`,
        [req.user!.id]
      );
      const lookups = await db.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM dict_lookups WHERE user_id = $1`,
        [req.user!.id]
      );
      const masteries = [0, 0, 0, 0];
      for (const row of mastery.rows) {
        if (row.mastery >= 0 && row.mastery <= 3) masteries[row.mastery] = row.n;
      }
      res.json({
        wordCount: words.rows[0]?.n ?? 0,
        bookCount: book.rows[0]?.n ?? 0,
        masteryCounts: masteries,
        lookupCount: lookups.rows[0]?.n ?? 0,
        onlineEnabled: config.dictOnline,
      });
    })
  );

  return router;
}
