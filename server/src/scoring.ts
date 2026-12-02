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

/* ---------------- 雅思听力「页面镜像」：文本答案判分 ---------------- */

export interface PaperItemResult {
  no: number;
  /** 可接受的答案（展示用，提交后才下发） */
  answers: string[];
  /** 考生的原始输入 */
  yours: string;
  correct: boolean;
  /** 只差一个字母（拼写错误）：不计分，但结果页会标出来 */
  nearMiss: boolean;
}

export interface PaperScoreResult {
  items: PaperItemResult[];
  correct: number;
  total: number;
  scorePercent: number;
}

/**
 * 文本答案归一化（§5.4）：
 * 小写、去首尾空白、合并连续空格、去掉首尾标点；
 * 冠词差异宽容 —— 比较前把两边的 `the/a/an` 去掉（除非答案本身就是一个冠词）。
 */
export function normaliseAnswer(raw: string): string {
  let value = String(raw ?? '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[\s.,;:!?()\[\]"']+|[\s.,;:!?()\[\]"']+$/g, '');
  // 数值答案的常见等价写法：2.30 / 2:30 / 230 不互相等同，但 "250 (sterling)" 会先被答案表覆盖
  value = value.replace(/\bthe\s+/g, '').replace(/^(a|an)\s+/, '');
  return value;
}

/** 编辑距离是否为 1（只用于标「拼写错误」，不用于判分） */
function isOneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  const [shortSide, longSide] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  let j = 0;
  let diff = 0;
  while (i < shortSide.length && j < longSide.length) {
    if (shortSide[i] === longSide[j]) {
      i += 1;
      j += 1;
      continue;
    }
    diff += 1;
    if (diff > 1) return false;
    if (shortSide.length === longSide.length) {
      i += 1;
      j += 1;
    } else {
      j += 1;
    }
  }
  return true;
}

/**
 * 答案里带括号的写法表示"可省略"：`(the) only guest` 既接受 "the only guest"，
 * 也接受 "only guest"。这里把两种形态都展开再比。
 */
function answerVariants(answer: string): string[] {
  const variants = [answer];
  if (answer.includes('(')) {
    variants.push(answer.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim());
  }
  return variants;
}

function matches(given: string, accepted: string[]): boolean {
  const value = normaliseAnswer(given);
  if (!value) return false;
  return accepted.some((item) =>
    answerVariants(item).some((variant) => normaliseAnswer(variant) === value)
  );
}

/**
 * 判分：
 * - 单选/文本：与任意一个备选答案一致即得分；
 * - 多选「IN EITHER ORDER」：两题答案**整体**比较，顺序不限；整体对不上再逐题判，
 *   避免"两题都对但写反了被判 0 分"；
 * - 拼写只差一个字母：标 nearMiss，不计分。
 */
export function scoreListeningPaper(
  answers: Record<string, string[]>,
  eitherOrder: number[][],
  given: Record<string, string | undefined>
): PaperScoreResult {
  const keys = Object.keys(answers)
    .map(Number)
    .sort((a, b) => a - b);

  const results = new Map<number, PaperItemResult>();
  for (const no of keys) {
    results.set(no, {
      no,
      answers: answers[String(no)] ?? [],
      yours: String(given[String(no)] ?? '').trim(),
      correct: false,
      nearMiss: false,
    });
  }

  /* 先处理「顺序不限」的题组：整体匹配成功就把整组直接判对。
     组大小不固定：剑桥有 2 题一组（5–6、11&12）也有 3 题一组（18–20）。 */
  const paired = new Set<number>();
  for (const group of eitherOrder) {
    if (group.length < 2) continue;
    const items = group.map((no) => results.get(no)).filter(Boolean) as PaperItemResult[];
    if (items.length !== group.length) continue;
    for (const item of items) paired.add(item.no);

    const givenSet = items.map((item) => normaliseAnswer(item.yours)).sort();
    // 每组每个题位可能有多个可接受写法，取第一个作为"整体比较"的代表
    const keySet = items.map((item) => normaliseAnswer(item.answers[0] ?? '')).sort();
    const allPresent = givenSet.every((value) => value.length > 0);
    if (allPresent && givenSet.join('|') === keySet.join('|')) {
      for (const item of items) item.correct = true;
      continue;
    }
    // 整体对不上：退回逐题判（例如只对了一个）
    for (const item of items) item.correct = matches(item.yours, item.answers);
  }

  for (const item of results.values()) {
    if (paired.has(item.no)) continue;
    item.correct = matches(item.yours, item.answers);
    if (!item.correct && item.yours) {
      item.nearMiss = item.answers.some((answer) =>
        isOneEditApart(normaliseAnswer(item.yours), normaliseAnswer(answer))
      );
    }
  }

  const items = [...results.values()];
  const correct = items.filter((item) => item.correct).length;
  const total = items.length;
  return {
    items,
    correct,
    total,
    scorePercent: total > 0 ? Math.round((correct / total) * 1000) / 10 : 0,
  };
}

/**
 * 40 题听力 → band，**官方换算表**（§5.4）。
 *
 * 旧实现按题量等比换算，那是为了给"24 题自编题"折算；真题必须用官方表，
 * 否则 30 题全对和 40 题全对会给出同一个 band。
 */
export function listeningPaperBand(correct: number, total = 40): number | null {
  if (total < 30) return null; // 题量太少不套官方表，交给调用方显示正确率
  const table: [number, number][] = [
    [39, 9],
    [37, 8.5],
    [35, 8],
    [32, 7.5],
    [30, 7],
    [26, 6.5],
    [23, 6],
    [18, 5.5],
    [16, 5],
    [13, 4.5],
    [10, 4],
    [8, 3.5],
    [6, 3],
    [4, 2.5],
    [2, 2],
    [0, 1],
  ];
  for (const [min, band] of table) {
    if (correct >= min) return band;
  }
  return 1;
}
