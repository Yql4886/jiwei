import { EXAM_PAPERS } from './exams.js';
import { IELTS_LISTENING, IELTS_READING } from './ieltsReading.js';
import { IELTS_SPEAKING, IELTS_WRITING } from './ieltsWritingSpeaking.js';
import type {
  ChoiceQuestion,
  ClozeBlank,
  ExamPaper,
  IeltsListeningTest,
  IeltsQuestion,
  IeltsReadingTest,
  IeltsSpeakingTest,
  IeltsWritingTest,
} from './types.js';

/* ---------------- 英语模考 ---------------- */

export interface ObjectiveQuestion {
  id: string;
  answer: number;
}

/** 交卷后回看用的题目详情（含答案与解析） */
export interface QuestionDetail {
  id: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  type?: string;
  sectionTitle: string;
}

export function findPaper(paperId: string): ExamPaper | null {
  return EXAM_PAPERS.find((paper) => paper.id === paperId) ?? null;
}

export function findReadingTest(): IeltsReadingTest {
  return IELTS_READING;
}

export function findListeningTest(): IeltsListeningTest {
  return IELTS_LISTENING;
}

/** 取一套卷里所有可自动判分的题（翻译与写作不参与判分） */
export function objectiveQuestions(paper: ExamPaper): ObjectiveQuestion[] {
  const questions: ObjectiveQuestion[] = [];
  for (const section of paper.sections) {
    if (section.kind === 'vocab') {
      for (const question of section.questions) {
        questions.push({ id: question.id, answer: question.answer });
      }
    } else if (section.kind === 'cloze') {
      for (const blank of section.blanks) {
        questions.push({ id: blank.id, answer: blank.answer });
      }
    } else if (section.kind === 'reading') {
      for (const passage of section.passages) {
        for (const question of passage.questions) {
          questions.push({ id: question.id, answer: question.answer });
        }
      }
    }
  }
  return questions;
}

export function countSectionQuestions(paper: ExamPaper): { kind: string; title: string; questionCount: number }[] {
  return paper.sections.map((section) => {
    switch (section.kind) {
      case 'vocab':
        return { kind: section.kind, title: section.title, questionCount: section.questions.length };
      case 'cloze':
        return { kind: section.kind, title: section.title, questionCount: section.blanks.length };
      case 'reading':
        return {
          kind: section.kind,
          title: section.title,
          questionCount: section.passages.reduce((sum, passage) => sum + passage.questions.length, 0),
        };
      default:
        return { kind: section.kind, title: section.title, questionCount: 0 };
    }
  });
}

function stripChoice(question: ChoiceQuestion | IeltsQuestion) {
  const base: { id: string; stem: string; options: string[]; type?: string } = {
    id: question.id,
    stem: question.stem,
    options: question.options,
  };
  const withType = question as IeltsQuestion;
  if (withType.type) base.type = withType.type;
  return base;
}

export function examQuestionDetails(paper: ExamPaper): QuestionDetail[] {
  const details: QuestionDetail[] = [];
  for (const section of paper.sections) {
    if (section.kind === 'vocab') {
      for (const question of section.questions) {
        details.push({ ...question, sectionTitle: section.title });
      }
    } else if (section.kind === 'cloze') {
      section.blanks.forEach((blank, index) => {
        details.push({
          id: blank.id,
          stem: `第 ${index + 1} 空`,
          options: blank.options,
          answer: blank.answer,
          explanation: blank.explanation,
          sectionTitle: section.title,
        });
      });
    } else if (section.kind === 'reading') {
      for (const passage of section.passages) {
        for (const question of passage.questions) {
          details.push({ ...question, sectionTitle: `${section.title} · ${passage.title}` });
        }
      }
    }
  }
  return details;
}

export function readingQuestionDetails(test: IeltsReadingTest): QuestionDetail[] {
  return test.passages.flatMap((passage) =>
    passage.questions.map((question) => ({
      ...question,
      sectionTitle: passage.title,
    }))
  );
}

export function listeningQuestionDetails(test: IeltsListeningTest): QuestionDetail[] {
  return test.sections.flatMap((section) =>
    section.questions.map((question) => ({
      ...question,
      sectionTitle: section.title,
    }))
  );
}

/** 下发给答题页的版本：去掉答案与解析 */
export function publicPaper(paper: ExamPaper) {
  return {
    id: paper.id,
    type: paper.type,
    title: paper.title,
    durationMinutes: paper.durationMinutes,
    totalQuestions: objectiveQuestions(paper).length,
    sections: paper.sections.map((section) => {
      switch (section.kind) {
        case 'vocab':
          return { kind: section.kind, title: section.title, questions: section.questions.map(stripChoice) };
        case 'cloze':
          return {
            kind: section.kind,
            title: section.title,
            passage: section.passage,
            blanks: section.blanks.map((blank: ClozeBlank) => ({ id: blank.id, options: blank.options })),
          };
        case 'reading':
          return {
            kind: section.kind,
            title: section.title,
            passages: section.passages.map((passage) => ({
              id: passage.id,
              title: passage.title,
              text: passage.text,
              questions: passage.questions.map(stripChoice),
            })),
          };
        case 'translation':
          return { kind: section.kind, title: section.title, prompt: section.prompt };
        case 'writing':
          return {
            kind: section.kind,
            title: section.title,
            prompt: section.prompt,
            minWords: section.minWords,
          };
      }
    }),
  };
}

/** 交卷后才给的参考内容（范文、采分点、自查清单） */
export function paperReview(paper: ExamPaper) {
  const translation = paper.sections.find((section) => section.kind === 'translation');
  const writing = paper.sections.find((section) => section.kind === 'writing');
  return {
    translation:
      translation && translation.kind === 'translation'
        ? {
            prompt: translation.prompt,
            reference: translation.reference,
            keyPoints: translation.keyPoints,
          }
        : null,
    writing:
      writing && writing.kind === 'writing'
        ? {
            prompt: writing.prompt,
            minWords: writing.minWords,
            reference: writing.reference,
            checklist: writing.checklist,
          }
        : null,
  };
}

/* ---------------- 雅思 ---------------- */

export function readingQuestions(test: IeltsReadingTest): ObjectiveQuestion[] {
  return test.passages.flatMap((passage) =>
    passage.questions.map((question) => ({ id: question.id, answer: question.answer }))
  );
}

export function listeningQuestions(test: IeltsListeningTest): ObjectiveQuestion[] {
  return test.sections.flatMap((section) =>
    section.questions.map((question) => ({ id: question.id, answer: question.answer }))
  );
}

export function publicReadingTest(test: IeltsReadingTest) {
  return {
    id: test.id,
    title: test.title,
    durationMinutes: test.durationMinutes,
    note: test.note,
    totalQuestions: readingQuestions(test).length,
    passages: test.passages.map((passage) => ({
      id: passage.id,
      title: passage.title,
      text: passage.text,
      questions: passage.questions.map(stripChoice),
    })),
  };
}

export function publicListeningTest(test: IeltsListeningTest) {
  return {
    id: test.id,
    title: test.title,
    durationMinutes: test.durationMinutes,
    note: test.note,
    totalQuestions: listeningQuestions(test).length,
    sections: test.sections.map((section) => ({
      id: section.id,
      title: section.title,
      transcript: section.transcript,
      questions: section.questions.map(stripChoice),
    })),
  };
}

export function writingTest(): IeltsWritingTest {
  return IELTS_WRITING;
}

export function speakingTest(): IeltsSpeakingTest {
  return IELTS_SPEAKING;
}

/** 官方 40 题换算表（精简版按题量等比放大到 40 题后再查表） */
const READING_BAND_TABLE: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6],
  [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [2, 1.5], [1, 1],
];

const LISTENING_BAND_TABLE: [number, number][] = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6],
  [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [2, 1.5], [1, 1],
];

function bandFromTable(correct: number, total: number, table: [number, number][]): number | null {
  if (total <= 0) return null;
  const scaled = Math.round((correct / total) * 40);
  for (const [minRaw, band] of table) {
    if (scaled >= minRaw) return band;
  }
  return 0;
}

export function readingBand(correct: number, total: number): number | null {
  return bandFromTable(correct, total, READING_BAND_TABLE);
}

export function listeningBand(correct: number, total: number): number | null {
  return bandFromTable(correct, total, LISTENING_BAND_TABLE);
}
