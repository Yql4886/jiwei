export interface ScoredItem {
  id: string;
  answer: number;
  yours: number | null;
  correct: boolean;
}

export interface ScoreResult {
  detail: ScoredItem[];
  correct: number;
  total: number;
  scorePercent: number;
}

/** 客观题判分：answers 是 { 题目 id: 选项下标 } */
export function scoreAnswers(
  questions: { id: string; answer: number }[],
  answers: Record<string, number | undefined>
): ScoreResult {
  const detail: ScoredItem[] = questions.map((question) => {
    const raw = answers[question.id];
    const yours = typeof raw === 'number' && Number.isInteger(raw) ? raw : null;
    return { id: question.id, answer: question.answer, yours, correct: yours === question.answer };
  });
  const correct = detail.filter((item) => item.correct).length;
  const total = questions.length;
  return {
    detail,
    correct,
    total,
    scorePercent: total > 0 ? Math.round((correct / total) * 1000) / 10 : 0,
  };
}
