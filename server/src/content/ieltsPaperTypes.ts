/**
 * 雅思听力「页面镜像」题库的类型（方案 B）。
 *
 * 数据由 `scripts/prepare-ielts-papers.py` 生成到 `ieltsPapers.generated.ts`；
 * 这里只放类型，避免生成物里塞一堆 interface。
 */

export interface IeltsPaperPage {
  /** PDF 里的页码（1 起） */
  page: number;
  /** 相对 `client/public/ielts-papers/<book>/<test>/` 的文件名 */
  file: string;
  bytes?: number;
}

export interface IeltsPaperManifest {
  id: string;
  book: number;
  test: number;
  title: string;
  /** 来源 PDF 文件名（排查「题目页与音频对不上」时用） */
  pdf?: string;
  pages: IeltsPaperPage[];
  /** 第几节 → 该节的页码（用于「分节播放」时自动翻到对应页） */
  sections: Record<string, number[]>;
  questionCount: number;
  /** 答案来源：manual = 人工核对；draft = 从 PDF 文字层抽的草稿；none = 没有答案 */
  answerSource: 'manual' | 'draft' | 'none';
  /** 能不能判分（没有答案就只能练习，不显示分数） */
  scored: boolean;
}

export interface IeltsPaperAnswerSet {
  id: string;
  book: number;
  test: number;
  scored: boolean;
  /** 题号 → 可接受的答案（斜杠分隔的多写法已经在生成阶段拆开） */
  answers: Record<string, string[]>;
  /** 「IN EITHER ORDER」的题号对：两题答案整体比较，不要求顺序 */
  eitherOrder: number[][];
}
