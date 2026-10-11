/**
 * 英语模块的内容契约：词库、英语模考、雅思模考的数据形状。
 * 内容文件（words.ts / exams.ts / ieltsReading.ts / ieltsWritingSpeaking.ts）都实现这里的类型，
 * 服务端只负责取内容、判分与存记录。
 */

/* ---------------- 词库 ---------------- */

export interface SeedWord {
  /** 小写单词或短语 */
  term: string;
  /** 音标，如 /ˈæpl/ */
  phonetic: string;
  /** 词性，多个用 "; " 分隔，如 "n.; v." */
  pos: string;
  /** 中文释义，多个义项用 "; " 分隔 */
  meaningCn: string;
  /** 英文释义（一句） */
  meaningEn: string;
  /** 英文例句 */
  example: string;
  /** 例句中文翻译 */
  exampleCn: string;
  /** 标签：cet4 / cet6 / kaoyan / gaokao / ielts */
  tags: string[];
}

/* ---------------- 英语模考 ---------------- */

export type ExamType = 'cet4' | 'cet6' | 'kaoyan' | 'gaokao';

export interface ChoiceQuestion {
  /** 全局唯一 id，如 "cet4-v1" */
  id: string;
  stem: string;
  /** 4 个选项，不带 "A." 前缀 */
  options: string[];
  /** 正确选项下标 0-3 */
  answer: number;
  /** 中文解析 */
  explanation: string;
}

export interface ClozeBlank {
  id: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  text: string;
  questions: ChoiceQuestion[];
}

export interface VocabSection {
  kind: 'vocab';
  title: string;
  questions: ChoiceQuestion[];
}

export interface ClozeSection {
  kind: 'cloze';
  title: string;
  /** 含 {{1}} {{2}} 占位符的短文，空号与 blanks 顺序一致 */
  passage: string;
  blanks: ClozeBlank[];
}

export interface ReadingSection {
  kind: 'reading';
  title: string;
  passages: ReadingPassage[];
}

export interface TranslationSection {
  kind: 'translation';
  title: string;
  /** 中文原文（或题目要求） */
  prompt: string;
  /** 参考译文 */
  reference: string;
  /** 采分点 */
  keyPoints: string[];
}

export interface WritingSection {
  kind: 'writing';
  title: string;
  prompt: string;
  minWords: number;
  /** 参考范文 */
  reference: string;
  /** 自查清单 */
  checklist: string[];
}

export type ExamSection =
  | VocabSection
  | ClozeSection
  | ReadingSection
  | TranslationSection
  | WritingSection;

export interface ExamPaper {
  id: string;
  type: ExamType;
  title: string;
  durationMinutes: number;
  sections: ExamSection[];
}

/* ---------------- 雅思模考 ---------------- */

export interface IeltsQuestion extends ChoiceQuestion {
  /** 可选：题目类型标签，如 "TRUE/FALSE/NOT GIVEN" */
  type?: string;
}

export interface IeltsReadingPassage {
  id: string;
  title: string;
  text: string;
  questions: IeltsQuestion[];
}

export interface IeltsReadingTest {
  id: string;
  title: string;
  durationMinutes: number;
  /** 说明：本套为精简版，band 按题量等比换算 */
  note: string;
  passages: IeltsReadingPassage[];
}

export interface IeltsListeningSection {
  id: string;
  title: string;
  /** 听力文稿（音频待接入，先做文稿版） */
  transcript: string;
  questions: IeltsQuestion[];
}

export interface IeltsListeningTest {
  id: string;
  title: string;
  durationMinutes: number;
  note: string;
  sections: IeltsListeningSection[];
}

export interface IeltsWritingTask {
  id: string;
  part: 1 | 2;
  prompt: string;
  minWords: number;
  minutes: number;
  /** 参考范文 */
  model: string;
  checklist: string[];
  /** Task 1 的图表数据（用表格代替图片） */
  dataTable?: { caption: string; headers: string[]; rows: string[][] };
}

export interface IeltsWritingTest {
  id: string;
  title: string;
  tasks: IeltsWritingTask[];
}

export interface IeltsSpeakingPart1 {
  id: string;
  topic: string;
  questions: string[];
}

export interface IeltsSpeakingPart2 {
  id: string;
  cueCard: string;
  bullets: string[];
  /** 陈述分钟数，通常 2 分钟 */
  minutes: number;
}

export interface IeltsSpeakingPart3 {
  id: string;
  topic: string;
  questions: string[];
}

export interface IeltsSpeakingTest {
  id: string;
  title: string;
  part1: IeltsSpeakingPart1[];
  part2: IeltsSpeakingPart2[];
  part3: IeltsSpeakingPart3[];
  /** 自评清单（流利度、词汇、语法、发音） */
  checklist: string[];
}
