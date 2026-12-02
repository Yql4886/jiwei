import { IELTS_PAPERS } from './ieltsPapers.generated.js';
import type { IeltsPaperAnswerSet, IeltsPaperManifest } from './ieltsPaperTypes.js';

/**
 * 雅思听力「页面镜像」题库（方案 B）。
 *
 * 数据由 `scripts/prepare-ielts-papers.py` 生成；这里只做查询与对外投影。
 * **答案只在这个模块里流转，绝不出现在给页面的响应里** —— 提交后才随判分结果回传。
 */

export interface PaperSummary {
  id: string;
  book: number;
  test: number;
  title: string;
  pageCount: number;
  questionCount: number;
  scored: boolean;
  answerSource: IeltsPaperManifest['answerSource'];
}

export function listPapers(): PaperSummary[] {
  return IELTS_PAPERS.map(({ paper }) => ({
    id: paper.id,
    book: paper.book,
    test: paper.test,
    title: paper.title,
    pageCount: paper.pages.length,
    questionCount: paper.questionCount,
    scored: paper.scored,
    answerSource: paper.answerSource,
  })).sort((a, b) => a.book - b.book || a.test - b.test);
}

export function findPaper(id: string): { paper: IeltsPaperManifest; answers: IeltsPaperAnswerSet | null } | null {
  return IELTS_PAPERS.find((item) => item.paper.id === id) ?? null;
}

/** 图片是静态资源，按 book/test 分目录放在 client/public/ielts-papers 下 */
export function paperBasePath(paper: IeltsPaperManifest): string {
  const book = String(paper.book).padStart(2, '0');
  return `/ielts-papers/book-${book}/test-${paper.test}`;
}

/** 给页面的投影：去掉答案，只留题面 */
export function publicPaper(paper: IeltsPaperManifest) {
  const base = paperBasePath(paper);
  return {
    id: paper.id,
    book: paper.book,
    test: paper.test,
    title: paper.title,
    questionCount: paper.questionCount,
    scored: paper.scored,
    answerSource: paper.answerSource,
    sections: paper.sections,
    pages: paper.pages.map((item) => ({
      page: item.page,
      url: `${base}/${item.file}`,
    })),
  };
}
