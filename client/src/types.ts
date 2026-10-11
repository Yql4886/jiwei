export interface Profile {
  id: number;
  username: string;
  themeMode: 'auto' | 'light' | 'dark';
}

export interface HabitStats {
  todayDone: boolean;
  streak: number;
  weekCount: number;
  weekTarget: number;
  totalCheckins: number;
}

export interface Habit {
  id: number;
  name: string;
  icon: string;
  frequencyType: 'daily' | 'weekly' | 'weekdays';
  weeklyTarget: number;
  weekdays: number[];
  reminderTime: string | null;
  reminderEnabled: boolean;
  stats: HabitStats;
}

export interface Checkin {
  id: number;
  habit_id: number;
  date: string;
  source: string;
}

export interface Template {
  id: number;
  name: string;
  icon: string;
  frequencyType: 'daily' | 'weekly' | 'weekdays';
  weeklyTarget: number;
  weekdays: number[];
  description: string;
}

export interface FocusSummary {
  todayMinutes: number;
  weekMinutes: number;
  totalMinutes: number;
  perWeek: { monday: string; minutes: number }[];
}

export interface HeatmapDay {
  date: string;
  checkins: number;
  focusMinutes: number;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  t: string;
  altitude?: number | null;
  accuracy?: number | null;
}

export interface RunSplit {
  seq: number;
  distanceMeters: number;
  durationSeconds: number;
}

export interface RunSummary {
  id: number;
  kind: 'outdoor' | 'indoor';
  planId: string | null;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  calories: number;
  avgPaceSeconds: number | null;
  bestPaceSeconds: number | null;
  habitId: number | null;
  habitName: string | null;
  note: string;
}

export interface RunDetail extends RunSummary {
  points: GeoPoint[];
  splits: RunSplit[];
}

export interface RunningStats {
  weekRuns: number;
  weekDistanceMeters: number;
  weekDurationSeconds: number;
  totalRuns: number;
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  weekDays: { date: string; runs: number; distanceMeters: number; durationSeconds: number }[];
}

/* ---------------- 英语：词典 ---------------- */

export interface DictWord {
  term: string;
  phonetic: string;
  pos: string;
  meaningCn: string;
  meaningEn: string;
  example: string;
  exampleCn: string;
  tags: string[];
  source?: string;
}

export interface DictLookupResult {
  entry: DictWord | null;
  source: 'local' | 'api' | 'none';
  onlineEnabled: boolean;
}

export interface DictBookItem {
  id: number;
  term: string;
  mastery: number;
  note: string;
  reviewedAt: string | null;
  word: DictWord | null;
}

export interface DictHistoryItem {
  id: number;
  term: string;
  source: string;
  createdAt: string;
}

export interface DictStats {
  wordCount: number;
  bookCount: number;
  masteryCounts: number[];
  lookupCount: number;
  onlineEnabled: boolean;
}

/* ---------------- 英语：模考 ---------------- */

export interface QuizQuestion {
  id: string;
  stem: string;
  options: string[];
  type?: string;
}

export type ExamSectionKind = 'vocab' | 'cloze' | 'reading' | 'translation' | 'writing';

export interface ExamSectionPublic {
  kind: ExamSectionKind;
  title: string;
  questions?: QuizQuestion[];
  passage?: string;
  blanks?: { id: string; options: string[] }[];
  passages?: { id: string; title: string; text: string; questions: QuizQuestion[] }[];
  prompt?: string;
  minWords?: number;
}

export interface ExamPaperPublic {
  id: string;
  type: string;
  title: string;
  durationMinutes: number;
  totalQuestions: number;
  sections: ExamSectionPublic[];
}

export interface ExamListItem {
  id: string;
  type: string;
  title: string;
  durationMinutes: number;
  totalQuestions: number;
  sections: { kind: string; title: string; questionCount: number }[];
}

export interface AttemptDetailItem {
  id: string;
  answer: number;
  yours: number | null;
  correct: boolean;
}

export interface AttemptSummary {
  id: number;
  kind: string;
  paperId: string;
  paperTitle: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  band: number | null;
  durationSeconds: number;
  writing: string;
  createdAt: string;
  habitId: number | null;
}

export interface AttemptFull extends AttemptSummary {
  detail: AttemptDetailItem[];
}

export interface ExamReview {
  translation: { prompt: string; reference: string; keyPoints: string[] } | null;
  writing: { prompt: string; minWords: number; reference: string; checklist: string[] } | null;
}

export interface ExamSubmitResult {
  attempt: AttemptFull;
  checkin: { id: number } | null;
  review: ExamReview;
  missed: number;
  unanswered: number;
}

/* ---------------- 英语：雅思 ---------------- */

export interface IeltsOverview {
  reading: {
    id: string;
    title: string;
    durationMinutes: number;
    note: string;
    passageCount: number;
    questionCount: number;
  };
  listening: {
    id: string;
    title: string;
    durationMinutes: number;
    note: string;
    sectionCount: number;
    questionCount: number;
  };
  writing: {
    id: string;
    title: string;
    tasks: { id: string; part: 1 | 2; minutes: number; minWords: number }[];
  };
  speaking: {
    id: string;
    title: string;
    part1Topics: number;
    part2Cards: number;
    part3Topics: number;
  };
}

export interface IeltsReadingPublic {
  id: string;
  title: string;
  durationMinutes: number;
  note: string;
  totalQuestions: number;
  passages: { id: string; title: string; text: string; questions: QuizQuestion[] }[];
}

export interface IeltsListeningPublic {
  id: string;
  title: string;
  durationMinutes: number;
  note: string;
  totalQuestions: number;
  sections: { id: string; title: string; transcript: string; questions: QuizQuestion[] }[];
}

export interface IeltsWritingTask {
  id: string;
  part: 1 | 2;
  prompt: string;
  minWords: number;
  minutes: number;
  model: string;
  checklist: string[];
  dataTable?: { caption: string; headers: string[]; rows: string[][] };
}

export interface IeltsWritingPublic {
  id: string;
  title: string;
  tasks: IeltsWritingTask[];
}

export interface IeltsSpeakingPublic {
  id: string;
  title: string;
  part1: { id: string; topic: string; questions: string[] }[];
  part2: { id: string; cueCard: string; bullets: string[]; minutes: number }[];
  part3: { id: string; topic: string; questions: string[] }[];
  checklist: string[];
}

export interface QuestionDetail {
  id: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
  type?: string;
  sectionTitle: string;
}
