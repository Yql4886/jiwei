import type { Db } from '../db.js';
import { SEED_WORDS } from './words.js';

/** 每个数据库实例只灌一次内置词库（测试用内存库也能各自灌一次） */
const seeded = new WeakMap<Db, Promise<void>>();

export function ensureSeedWords(db: Db): Promise<void> {
  let promise = seeded.get(db);
  if (!promise) {
    promise = insertSeedWords(db).catch((error: unknown) => {
      seeded.delete(db);
      throw error;
    });
    seeded.set(db, promise);
  }
  return promise;
}

async function insertSeedWords(db: Db): Promise<void> {
  const CHUNK = 60;
  for (let start = 0; start < SEED_WORDS.length; start += CHUNK) {
    const chunk = SEED_WORDS.slice(start, start + CHUNK);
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
        'seed'
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
    });
    await db.query(
      `INSERT INTO words (term, phonetic, pos, meaning_cn, meaning_en, example, example_cn, tags, source)
       VALUES ${rows.join(', ')}
       ON CONFLICT (term) DO NOTHING`,
      values
    );
  }
}
