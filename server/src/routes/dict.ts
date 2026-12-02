import { Router } from 'express';
import { z } from 'zod';
import type { Db, DbRow } from '../db.js';
import { asyncHandler } from '../middleware.js';
import { config } from '../config.js';
import { ensureSeedWords } from '../content/seed.js';
import { findZhByEnglish, hasChinese, searchZhIndex, type ZhMatch } from '../content/dictZh.js';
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

/**
 * 英文 → 中文释义（有道 suggest 的公开接口）。
 *
 * 为什么需要第二个来源：dictionaryapi.dev 只给英文释义，App 里查到的生词就没有中文。
 * 该接口本机实测 200 / ~0.1s，取第一条 explain 作为 meaningCn 兜底；
 * 离线、被拦或超时都返回空串，不影响主流程。
 */
async function fetchChineseGloss(term: string): Promise<string> {
  if (!config.dictOnline) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const url =
      'https://dict.youdao.com/suggest?num=3&ver=3.0&doctype=json&cache=false&le=en&q=' +
      encodeURIComponent(term);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return '';
    const data = (await res.json()) as {
      data?: { entries?: { entry?: string; explain?: string }[] };
    };
    const entries = data.data?.entries ?? [];
    const exact = entries.find((item) => (item.entry ?? '').toLowerCase() === term.toLowerCase());
    const explain = (exact ?? entries[0])?.explain ?? '';
    return explain.split(/\r?\n/)[0]?.trim() ?? '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 「每行一个词」的极简导入：`apple 苹果`、`apple,苹果`、`apple：苹果`、`take off 起飞` 都认。
 *
 * 为什么加它：CSV/JSON 对本机用户太繁琐，而「从任何地方复制一份词表贴进来」是最常见的用法。
 */
/**
 * 中文 → 英文候选词（有道 suggest 的 `le=zh` 模式）。
 *
 * 本地词库只有 180 词，很多中文查不到；这条接口能把「苹果」变成 apple / apple pie。
 * 只保留**单个英文单词**形态的候选，过滤掉 "Apple Inc" 这类短语噪音。
 */
async function fetchChineseCandidates(query: string): Promise<string[]> {
  if (!config.dictOnline) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const url =
      'https://dict.youdao.com/suggest?num=8&ver=3.0&doctype=json&cache=false&le=zh&q=' +
      encodeURIComponent(query);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: { entries?: { explain?: string }[] } };
    const terms = (data.data?.entries ?? [])
      .map((item) => (item.explain ?? '').trim().toLowerCase())
      .filter((term) => /^[a-z][a-z'’\-]*$/.test(term));
    return [...new Set(terms)].slice(0, 5);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 「每行一个词」的导入解析（D-13）。
 *
 * 规则只有一条，页面文案与实现必须说同一件事：
 *
 * 1. **一级分隔符**：`,` `，` `、` `;` `；` `:` `：` `|` `｜` 制表符 —— 取行内**第一个**；
 * 2. 整行没有任何一级分隔符时，才退到「空白分隔」：
 *    - 行内出现中文时，在第一个中文字符前切开（`take off 起飞` → 词组不会被切成 take / off 起飞）；
 *    - 纯英文时，在第一个空白处切开（`apple red fruit` → apple + red fruit）；
 * 3. 行首序号（`1.` `2、` `3)`）自动剥离，从笔记里复制带编号的词表也能直接导入；
 * 4. `#` / `//` 开头的行是注释，跳过；空行忽略；
 * 5. 解析不了的行不静默丢弃，**逐行给出原因**，由页面展示。
 */
function fromLines(text: string): { words: SeedWord[]; errors: string[] } {
  const words: SeedWord[] = [];
  const errors: string[] = [];

  const PRIMARY_SEPARATOR = /[,\t，、;；:：|｜]/;
  const splitAtPrimary = /^(.+?)\s*[,\t，、;；:：|｜]\s*(.+)$/;
  const splitAtCjk = /^([^\u3400-\u9fff]+?)\s*[,\s]+([\u3400-\u9fff].*)$/;
  const splitAtSpace = /^(\S+)\s+(.+)$/;

  text.split(/\r?\n/).forEach((raw, index) => {
    const lineNo = index + 1;
    let line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) return;

    // 行首序号：1. / 1、 / 1) / 1．
    line = line.replace(/^\d{1,4}\s*[.、)．]\s*/, '').trim();
    if (!line) {
      errors.push(`第 ${lineNo} 行：只有序号，没有内容`);
      return;
    }

    let term = '';
    let meaning = '';

    const primary = line.match(splitAtPrimary);
    if (primary) {
      term = primary[1].trim();
      meaning = primary[2].trim();
    } else if (!PRIMARY_SEPARATOR.test(line)) {
      const cjk = line.match(splitAtCjk);
      if (cjk) {
        term = cjk[1].trim();
        meaning = cjk[2].trim();
      } else {
        const space = line.match(splitAtSpace);
        if (space) {
          term = space[1].trim();
          meaning = space[2].trim();
        } else {
          // 整行只有一个词：保留下来，好让失败原因说清「缺的是释义」
          term = line.trim();
        }
      }
    }

    if (!term || !meaning) {
      if (!meaning && term) {
        errors.push(`第 ${lineNo} 行：只有单词「${term}」，没有释义`);
      } else {
        errors.push(`第 ${lineNo} 行：读不出「单词 + 释义」两段，可用逗号、制表符或空格分开`);
      }
      return;
    }
    if (!/[A-Za-z]/.test(term)) {
      errors.push(`第 ${lineNo} 行：「${term}」里没有英文字母，这个词条无法用于查词`);
      return;
    }
    if (term.length > 60) {
      errors.push(`第 ${lineNo} 行：单词过长（${term.length} 字符，上限 60）`);
      return;
    }

    words.push({
      term: term.replace(/\s+/g, ' ').toLowerCase(),
      phonetic: '',
      pos: '',
      meaningCn: meaning,
      meaningEn: '',
      example: '',
      exampleCn: '',
      tags: ['import'],
    });
  });

  return { words, errors };
}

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

/**
 * 内置离线词库（ECDICT 裁剪版，D-04）。
 *
 * **必须 lazy import**：这份数据有一万多条、上兆字节，App 里是 WebView 主线程解析，
 * 启动时加载会拖慢首屏；只有用户真的打开词典时才需要它。
 */
export interface EcdictWord {
  term: string;
  phonetic: string;
  translation: string;
  tags: string[];
  rank: number;
}

interface EcdictIndex {
  byTerm: Map<string, EcdictWord>;
  /** 已按词频排好序，中文扫描时直接从最常用的往下取 */
  list: EcdictWord[];
}

let ecdictCache: Promise<EcdictIndex> | null = null;

function loadEcdict(): Promise<EcdictIndex> {
  ecdictCache ??= import('../content/ecdict.generated.js').then((mod) => {
    const list: EcdictWord[] = mod.ECDICT_WORDS.map(([term, phonetic, translation, tags, rank]) => ({
      term,
      phonetic,
      translation,
      tags: tags ? tags.split(' ').filter(Boolean) : [],
      rank,
    }));
    list.sort((a, b) => a.rank - b.rank || a.term.localeCompare(b.term));
    const byTerm = new Map<string, EcdictWord>();
    for (const word of list) byTerm.set(word.term, word);
    return { byTerm, list };
  });
  return ecdictCache;
}

/** ECDICT 词条 → 接口统一的词形 */
function ecdictToWord(word: EcdictWord) {
  return {
    term: word.term,
    phonetic: word.phonetic ? `/${word.phonetic}/` : '',
    pos: '',
    meaningCn: word.translation,
    // ECDICT 是英汉词典，没有英文释义；中英双向里这一半由内置中文索引负责
    meaningEn: '',
    example: '',
    exampleCn: '',
    tags: [...word.tags, 'ecdict'],
    source: 'ecdict' as const,
  };
}

/** 英文：完全相等 → 前缀 → 包含，同档按词频 */
async function searchEcdictEnglish(query: string, limit: number): Promise<EcdictWord[]> {
  const { byTerm, list } = await loadEcdict();
  if (list.length === 0) return [];
  const exact = byTerm.get(query);
  const out: EcdictWord[] = exact ? [exact] : [];
  if (out.length >= limit) return out.slice(0, limit);

  const prefix: EcdictWord[] = [];
  const contains: EcdictWord[] = [];
  for (const word of list) {
    if (word === exact) continue;
    if (word.term.startsWith(query)) prefix.push(word);
    else if (word.term.includes(query)) contains.push(word);
    if (prefix.length >= limit && contains.length >= limit) break;
  }
  return [...out, ...prefix, ...contains].slice(0, limit);
}

/**
 * 中文：释义里包含查询，按「命中位置 → 词频」排序。
 *
 * 为什么要看命中位置：查「宇宙」时 `world`（n. 世界, 地球, 宇宙…）与 `universe`（n. 宇宙, 星系）
 * 都包含这两个字，但显然 `universe` 才是用户要的 —— 释义里越靠前，说明这个词条的主要义项就是它。
 */
async function searchEcdictChinese(query: string, limit: number): Promise<EcdictWord[]> {
  const { list } = await loadEcdict();
  if (list.length === 0) return [];

  const scored: { word: EcdictWord; at: number }[] = [];
  for (const word of list) {
    const at = word.translation.indexOf(query);
    if (at >= 0) scored.push({ word, at });
  }
  scored.sort((a, b) => a.at - b.at || a.word.rank - b.word.rank);
  return scored.slice(0, limit).map((item) => item.word);
}

/** 把 ECDICT 词条落库，之后生词本 / 历史 / 英文查询都复用同一条数据 */
async function materialiseEcdict(db: Db, word: EcdictWord): Promise<void> {
  const shaped = ecdictToWord(word);
  await db.query(
    `INSERT INTO words (term, phonetic, pos, meaning_cn, meaning_en, example, example_cn, tags, source)
     VALUES ($1, $2, '', $3, '', '', '', $4, 'seed')
     ON CONFLICT (term) DO UPDATE SET
       phonetic = CASE WHEN words.phonetic = '' THEN EXCLUDED.phonetic ELSE words.phonetic END,
       meaning_cn = CASE
         WHEN words.meaning_cn = '' THEN EXCLUDED.meaning_cn
         WHEN position(EXCLUDED.meaning_cn in words.meaning_cn) > 0 THEN words.meaning_cn
         ELSE words.meaning_cn || '；' || EXCLUDED.meaning_cn
       END`,
    [shaped.term, shaped.phonetic, shaped.meaningCn, JSON.stringify(['ecdict'])]
  );
}

/**
 * 把中文索引命中的词条写进 `words`（离线可用的关键一步）。
 *
 * 为什么要落库而不是每次现拼：
 * - 生词本、查询历史、模糊搜索都依赖 `words` 表；
 * - 同一个英文词可能对应多个中文词（clean ← 打扫 / 干净），
 *   落库时把释义合并起来，查任何一边都能看到完整的中文释义。
 */
async function materialiseZhMatches(db: Db, matches: ZhMatch[]): Promise<void> {
  for (const match of matches) {
    const term = match.en.toLowerCase();
    await db.query(
      `INSERT INTO words (term, phonetic, pos, meaning_cn, meaning_en, example, example_cn, tags, source)
       VALUES ($1, '', $2, $3, $4, '', '', $5, 'seed')
       ON CONFLICT (term) DO UPDATE SET
         meaning_cn = CASE
           WHEN words.meaning_cn = '' THEN EXCLUDED.meaning_cn
           WHEN position(EXCLUDED.meaning_cn in words.meaning_cn) > 0 THEN words.meaning_cn
           ELSE words.meaning_cn || '；' || EXCLUDED.meaning_cn
         END,
         meaning_en = CASE
           WHEN words.meaning_en = '' THEN EXCLUDED.meaning_en
           ELSE words.meaning_en
         END,
         pos = CASE WHEN words.pos = '' THEN EXCLUDED.pos ELSE words.pos END`,
      [term, match.pos, match.zh, match.gloss, JSON.stringify(['zh-index'])]
    );
  }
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

      // 中文输入要按「释义」反查英文单词（用户输入"苹果"应能找到 apple），
      // 之前只查 term，中文永远查不到 —— 这是「中文查找不到英语词汇」的根因。
      if (hasChinese(query)) {
        /* 链路：本地释义 LIKE → 内置中文索引（离线可用）→ 在线候选（联网兜底） */
        const byMeaning = await db.query<WordRow>(
          `SELECT ${WORD_COLUMNS} FROM words WHERE meaning_cn LIKE $1
           ORDER BY length(term) ASC, term ASC LIMIT $2`,
          [`%${like}%`, limit]
        );

        const localRows: WordRow[] = [];
        const seen = new Set<string>();

        /* 1) 内置中文索引：断网也能查到「苹果 / 跑步 / 认真」 */
        const matches = searchZhIndex(query, limit);
        if (matches.length > 0) {
          await materialiseZhMatches(db, matches);
          const terms = matches.map((match) => match.en.toLowerCase());
          const found = await db.query<WordRow>(
            `SELECT ${WORD_COLUMNS} FROM words WHERE term = ANY($1)`,
            [terms]
          );
          const byTerm = new Map(found.rows.map((row) => [row.term, row]));
          // 按索引的置信度顺序输出（完全相等 → 前缀 → 包含）
          for (const term of terms) {
            const row = byTerm.get(term);
            if (row && !seen.has(row.term)) {
              seen.add(row.term);
              localRows.push(row);
            }
          }
        }

        /* 2) 本地释义命中（用户自己导入的词表靠这条） */
        for (const row of byMeaning.rows) {
          if (seen.has(row.term)) continue;
          seen.add(row.term);
          localRows.push(row);
        }

        let rows: WordRow[] = localRows.slice(0, limit);

        /* 3) ECDICT 内置词库：一万多词按词频扫描，离线可用、无网络请求 */
        const ecdictHits = await searchEcdictChinese(query, limit);
        const extra: ReturnType<typeof ecdictToWord>[] = [];
        for (const hit of ecdictHits) {
          if (rows.length + extra.length >= limit) break;
          if (seen.has(hit.term)) continue;
          seen.add(hit.term);
          extra.push(ecdictToWord(hit));
        }

        // 本地与内置都不够时补联网候选
        if (rows.length + extra.length < limit) {
          const candidates = await fetchChineseCandidates(query);
          if (candidates.length > 0) {
            const existing = await db.query<WordRow>(
              `SELECT ${WORD_COLUMNS} FROM words WHERE term = ANY($1)`,
              [candidates]
            );
            for (const row of existing.rows) {
              if (!seen.has(row.term)) {
                rows.push(row);
                seen.add(row.term);
              }
            }
            const missing = candidates
              .filter((term) => !seen.has(term))
              .slice(0, Math.max(0, limit - rows.length - extra.length));
            res.json({
              results: [
                ...rows.map(toWord),
                ...extra,
                // 本地还没有的候选也给一条，点进去会走 /lookup 拉完整释义并缓存
                ...missing.map((term) => ({
                  id: 0,
                  term,
                  phonetic: '',
                  pos: '',
                  meaningCn: `「${query}」的英文候选（联网建议，点开可看释义）`,
                  meaningEn: '',
                  example: '',
                  exampleCn: '',
                  tags: ['online'],
                  source: 'api' as const,
                })),
              ],
            });
            return;
          }
        }
        res.json({ results: [...rows.map(toWord), ...extra] });
        return;
      }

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

      /* 内置 ECDICT 补齐：本地词库只有几百条，靠它才能「输三个字母就有词」 */
      const ecdictHits = await searchEcdictEnglish(query, limit);
      const seen = new Set(rows.map((row) => row.term));
      const extra = ecdictHits
        .filter((hit) => !seen.has(hit.term))
        .slice(0, Math.max(0, limit - rows.length))
        .map(ecdictToWord);

      res.json({ results: [...rows.map(toWord), ...extra] });
    })
  );

  router.post(
    '/lookup',
    asyncHandler(async (req, res) => {
      const { term } = z.object({ term: z.string().trim().min(1).max(60) }).parse(req.body);
      const key = normaliseTerm(term);

      let entry: ReturnType<typeof toWord> | null = null;
      let source: 'local' | 'ecdict' | 'api' | 'none' = 'none';

      /* 中文查询：先走内置中文索引（离线可用），命中后把词条落库再读出来，
         这样生词本、历史、下次英文查询都能复用同一条数据。 */
      if (hasChinese(key)) {
        const [match] = searchZhIndex(key, 1);
        if (match) {
          await materialiseZhMatches(db, [match]);
          const row = await db.query<WordRow>(
            `SELECT ${WORD_COLUMNS} FROM words WHERE term = $1`,
            [match.en.toLowerCase()]
          );
          if (row.rows[0]) {
            entry = toWord(row.rows[0]);
            source = 'local';
          }
        }
      }

      if (!entry) {
        const found = await db.query<WordRow>(`SELECT ${WORD_COLUMNS} FROM words WHERE term = $1`, [key]);
        entry = found.rows[0] ? toWord(found.rows[0]) : null;
        if (entry) source = 'local';
      }

      /* 内置 ECDICT（一万多词的离线库）：中文查英文、英文查中文都在这里命中 */
      if (!entry) {
        const hits = hasChinese(key)
          ? await searchEcdictChinese(key, 1)
          : await searchEcdictEnglish(key, 1);
        const [hit] = hits;
        if (hit) {
          await materialiseEcdict(db, hit);
          const row = await db.query<WordRow>(
            `SELECT ${WORD_COLUMNS} FROM words WHERE term = $1`,
            [hit.term]
          );
          if (row.rows[0]) {
            entry = toWord(row.rows[0]);
            source = 'ecdict';
          }
        }
      }

      if (!entry) {
        const online = await fetchOnline(key);
        if (online) {
          // dictionaryapi.dev 只给英文释义 —— 没有中文时补一条，否则查词看不到中文解释
          const meaningCn = online.meaningCn.trim() || (await fetchChineseGloss(key));
          const enriched = { ...online, meaningCn };
          await upsertWords(db, [enriched], 'api');
          entry = { ...enriched, source: 'api' };
          source = 'api';
        }
      } else if (!entry.meaningCn.trim()) {
        // 早先联网缓存下来的词条可能没有中文：补一次并写回词库，下次直接从本地命中
        const gloss = await fetchChineseGloss(key);
        if (gloss) {
          await db.query(`UPDATE words SET meaning_cn = $2 WHERE term = $1`, [key, gloss]);
          entry = { ...entry, meaningCn: gloss };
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
      let dictionary = await wordsByTerm(db, [term]);
      /* 词库还没收这个词时，先看内置中文索引里有没有（英文 → 中文反查）：
         这样「生词本」不会出现只有单词、没有任何释义的空条目。 */
      if (!dictionary.get(term)) {
        const zhMatches = findZhByEnglish(term);
        if (zhMatches.length > 0) {
          await materialiseZhMatches(db, zhMatches);
          dictionary = await wordsByTerm(db, [term]);
        }
      }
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
          format: z.enum(['csv', 'json', 'lines']),
          text: z.string().min(1).max(4_000_000),
          /** 只解析不写库：页面先给「解析预览 + 逐行原因」，用户确认后再真正导入 */
          dryRun: z.boolean().default(false),
        })
        .parse(req.body);
      const parsed =
        body.format === 'csv'
          ? fromCsv(body.text)
          : body.format === 'lines'
            ? fromLines(body.text)
            : fromJson(body.text);

      const errors = parsed.errors.slice(0, 50);

      if (body.dryRun) {
        res.json({
          dryRun: true,
          total: parsed.words.length,
          preview: parsed.words.slice(0, 8),
          skipped: parsed.errors.length,
          errors,
        });
        return;
      }

      if (parsed.words.length === 0) {
        res.status(400).json({ error: '没有解析到有效词条', errors });
        return;
      }
      const imported = await upsertWords(db, parsed.words, 'import');
      res.json({
        imported,
        skipped: parsed.errors.length,
        errors,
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
      /* 内置 ECDICT 的词条数（离线可用范围）：页面用它告诉用户「断网能查多少词」 */
      const ecdict = await loadEcdict();
      res.json({
        wordCount: words.rows[0]?.n ?? 0,
        bundledCount: ecdict.list.length,
        bookCount: book.rows[0]?.n ?? 0,
        masteryCounts: masteries,
        lookupCount: lookups.rows[0]?.n ?? 0,
        onlineEnabled: config.dictOnline,
      });
    })
  );

  return router;
}
