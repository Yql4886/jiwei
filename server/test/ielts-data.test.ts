import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { IELTS_PAPERS } from '../src/content/ieltsPapers.generated.js';

/**
 * 题库数据自身的护栏（不经过 HTTP）。
 *
 * 72 套是"全部可判分"的承诺，一旦某套少了答案、少了页面图，或者**改了答案却没重新生成**，
 * 用户看到的是"这道题我明明写对了却被判错"。这里把三类错挡住：
 *
 * 1. 答案不完整（不是 1–40 各一条）；
 * 2. 页面图不存在（线上就是 404 的空白页）；
 * 3. 来源与判分资格不一致（方案 v1.1 §4.1：draft 永远不置 scored），
 *    以及生成物与 `paper.json` 说法不一致（改了答案忘了重建）。
 */

const PAPERS_DIR = new URL('../../client/public/ielts-papers/', import.meta.url);

function paperDir(book: number, test: number): string {
  return fileURLToPath(new URL(`book-${String(book).padStart(2, '0')}/test-${test}/`, PAPERS_DIR));
}

/**
 * 页面扫描图是否随仓库分发。
 *
 * 答案是**否**：`*.jpg` 是剑桥真题的版权扫描页，已在 `.gitignore` 里排除，
 * 原始图由 `scripts/prepare-ielts-papers.py` 从本地 PDF 生成。
 * 所以「图片在磁盘上」这条断言只在**本地有素材**时生效；CI 上明确跳过并打印原因，
 * 而不是静默通过——否则本地删了图也发现不了。
 * 需要强制模拟「素材未就位」时：`JIWEI_PAPERS_NO_IMAGES=1 npm --prefix server test`
 */
const PAGE_ASSETS_PRESENT = (() => {
  if (process.env.JIWEI_PAPERS_NO_IMAGES === '1') return false;
  const first = IELTS_PAPERS[0];
  if (!first) return false;
  const dir = paperDir(first.paper.book, first.paper.test);
  return first.paper.pages.some((page) => existsSync(dir + page.file));
})();

describe('雅思真题题库数据', () => {
  it('72 套、id 唯一、题量统一为 40', () => {
    expect(IELTS_PAPERS).toHaveLength(72);
    const ids = IELTS_PAPERS.map(({ paper }) => paper.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { paper } of IELTS_PAPERS) {
      expect(paper.questionCount, paper.id).toBe(40);
      expect(paper.pages.length, paper.id).toBeGreaterThan(0);
      expect(Object.keys(paper.sections).sort(), paper.id).toEqual(['1', '2', '3', '4']);
    }
  });

  it('每套答案都是 1–40 各一条，且 eitherOrder 引用的题号真实存在', () => {
    for (const { paper, answers } of IELTS_PAPERS) {
      expect(answers, `${paper.id} 没有答案`).not.toBeNull();
      const numbers = Object.keys(answers!.answers)
        .map(Number)
        .sort((a, b) => a - b);
      expect(numbers, paper.id).toEqual(Array.from({ length: 40 }, (_, index) => index + 1));
      for (const number of numbers) {
        const forms = answers!.answers[String(number)];
        expect(Array.isArray(forms), `${paper.id} 第 ${number} 题`).toBe(true);
        expect(forms.length, `${paper.id} 第 ${number} 题没有答案`).toBeGreaterThan(0);
        expect(forms.every((form) => form.trim().length > 0), `${paper.id} 第 ${number} 题有空串`).toBe(true);
      }
      for (const group of answers!.eitherOrder) {
        expect(group.length, `${paper.id} 顺序组 ${group}`).toBeGreaterThanOrEqual(2);
        for (const number of group) expect(numbers, `${paper.id} 顺序组引用 ${number}`).toContain(number);
      }
    }
  });

  it('页面图片真的在磁盘上（素材未随仓库分发时跳过）', (ctx) => {
    if (!PAGE_ASSETS_PRESENT) {
      // eslint-disable-next-line no-console
      console.warn(
        '[ielts-data] 未检测到页面扫描图，跳过「图片在磁盘上」检查。' +
          '仓库不含版权扫描页，CI 属预期；本地请先跑 scripts/prepare-ielts-papers.py。',
      );
      ctx.skip();
      return;
    }
    const missing: string[] = [];
    for (const { paper } of IELTS_PAPERS) {
      const dir = paperDir(paper.book, paper.test);
      for (const page of paper.pages) {
        if (!existsSync(dir + page.file)) missing.push(`${paper.id}/${page.file}`);
      }
    }
    expect(missing, `缺少 ${missing.length} 张页面图`).toEqual([]);
  });

  it('draft 永远不判分；scored 的卷子必须是 manual', () => {
    for (const { paper } of IELTS_PAPERS) {
      if (paper.answerSource === 'draft') {
        expect(paper.scored, `${paper.id} 是草稿却标了 scored`).toBe(false);
      }
      if (paper.scored) {
        expect(paper.answerSource, `${paper.id} 可判分但来源不是 manual`).toBe('manual');
      }
    }
  });

  it('生成物与客户端 paper.json 的说法一致（防止改了答案没重建）', () => {
    for (const { paper } of IELTS_PAPERS) {
      const jsonPath = `${paperDir(paper.book, paper.test)}paper.json`;
      expect(existsSync(jsonPath), `${paper.id} 缺少 paper.json`).toBe(true);
      const onDisk = JSON.parse(readFileSync(jsonPath, 'utf-8')) as {
        scored: boolean;
        answerSource: string;
        sections: Record<string, number[]>;
        questionCount: number;
      };
      expect(onDisk.scored, paper.id).toBe(paper.scored);
      expect(onDisk.answerSource, paper.id).toBe(paper.answerSource);
      expect(onDisk.questionCount, paper.id).toBe(paper.questionCount);
      expect(onDisk.sections, paper.id).toEqual(paper.sections);
    }
  });
});
