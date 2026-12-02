/**
 * 从 ECDICT 生成内置离线词库（D-04）。
 *
 * 为什么需要这一步：ECDICT 全量是 77 万词条 / 约 200 MB SQLite，
 * 直接打进安装包不现实，第一次初始化也要在黑屏里跑很久。这里按**词频**裁剪，
 * 只保留日常与考试真正用得到的那一批，压成一份可以直接 import 的 TS 数据。
 *
 * 用法（Node ≥ 22，脚本用的是内置的 node:sqlite，不需要装依赖）：
 *
 *   node scripts/build-ecdict.mjs <ecdict.db 路径> [词条数]
 *
 * 例：
 *   node scripts/build-ecdict.mjs "%TEMP%\ecdict.db" 15000
 *
 * 数据来源：https://github.com/skywind3000/ECDICT （MIT）
 * 生成物：server/src/content/ecdict.generated.ts
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');
const OUT = join(repoRoot, 'server', 'src', 'content', 'ecdict.generated.ts');

const dbPath = process.argv[2];
const limit = Number(process.argv[3] ?? 15000);

if (!dbPath || !existsSync(dbPath)) {
  console.error('用法：node scripts/build-ecdict.mjs <ecdict.db 路径> [词条数]');
  process.exit(2);
}

console.log(`读取 ${dbPath} …`);
const db = new DatabaseSync(dbPath, { readOnly: true });

/* 频率：bnc / frq 越小越常用，0 表示没有排名。
   两个都有的取较小值；只有一个的用那一个；都没有的直接丢弃（生僻词、专有名词）。 */
const rows = db
  .prepare(
    `SELECT word, phonetic, translation, tag, bnc, frq
     FROM stardict
     WHERE translation IS NOT NULL AND translation <> ''`
  )
  .all();

console.log(`总词条 ${rows.length}`);

const WORD_RE = /^[a-z][a-z'’-]*$/;

function normaliseTranslation(raw) {
  return String(raw)
    .replace(/\r/g, '')
    .replace(/\n+/g, '；')
    .replace(/\s+/g, ' ')
    .replace(/(；)+/g, '；')
    .replace(/^；|；$/g, '')
    .trim()
    .slice(0, 220);
}

function rankOf(row) {
  const bnc = Number(row.bnc) || 0;
  const frq = Number(row.frq) || 0;
  if (bnc > 0 && frq > 0) return Math.min(bnc, frq);
  return bnc || frq;
}

const seen = new Set();
const picked = [];

for (const row of rows) {
  const word = String(row.word).trim().toLowerCase();
  if (!WORD_RE.test(word)) continue; // 短语、专有名词、带数字的都不收
  if (word.length > 24) continue;
  if (seen.has(word)) continue;
  const rank = rankOf(row);
  if (!rank) continue;
  const translation = normaliseTranslation(row.translation);
  if (!translation) continue;
  /* 释义里必须真的有中文，否则「中文反查」这一步没有意义 */
  if (!/[\u3400-\u9fff]/.test(translation)) continue;

  const phonetic = String(row.phonetic ?? '').trim();
  const tags = String(row.tag ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');

  seen.add(word);
  picked.push([word, phonetic, translation, tags, rank]);
}

console.log(`有词频且有中文释义的候选 ${picked.length}`);

picked.sort((a, b) => a[4] - b[4] || a[0].localeCompare(b[0]));
const chosen = picked.slice(0, limit).sort((a, b) => a[0].localeCompare(b[0]));

/* 生成 TS：元组比对象省一半体积，字段顺序固定为
   [单词, 音标, 中文释义, 考试标签, 词频排名] */
const escape = (value) => JSON.stringify(value);
const lines = chosen.map(
  ([word, phonetic, translation, tags, rank]) =>
    `[${escape(word)},${escape(phonetic)},${escape(translation)},${escape(tags)},${rank}],`
);

const header = `/**
 * 由 scripts/build-ecdict.mjs 生成，**不要手改**。
 *
 * 数据来源：ECDICT（https://github.com/skywind3000/ECDICT，MIT License）
 * 裁剪方式：保留有词频排名、且释义里含中文的词条，按 bnc/frq 取前 ${chosen.length} 条。
 * 字段顺序：[单词, 音标, 中文释义, 考试标签, 词频排名]
 *
 * 重新生成：
 *   node scripts/build-ecdict.mjs <ecdict.db> ${limit}
 */
export type EcdictEntry = readonly [word: string, phonetic: string, translation: string, tags: string, rank: number];

export const ECDICT_WORDS: readonly EcdictEntry[] = [
`;

writeFileSync(OUT, header + lines.join('\n') + '\n];\n', 'utf8');

console.log(`写入 ${OUT}`);
console.log(`词条 ${chosen.length} 条，文件 ${(statSync(OUT).size / 1024 / 1024).toFixed(2)} MB`);
console.log(`最常用的 5 条：${chosen.slice(0, 5).map((row) => row[0]).join(', ')}`);
db.close();
