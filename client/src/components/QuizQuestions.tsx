import type { QuizQuestion } from '../types';

interface QuizQuestionsProps {
  items: QuizQuestion[];
  answers: Record<string, number>;
  onSelect: (id: string, index: number) => void;
  /** 起始题号，用于跨 section 连续编号 */
  startNumber?: number;
  /** 题目容器的 id 前缀（题号导航靠它定位并滚动过去） */
  idPrefix?: string;
}

const OPTION_KEYS = 'ABCDEFGH';

export default function QuizQuestions({
  items,
  answers,
  onSelect,
  startNumber = 1,
  idPrefix,
}: QuizQuestionsProps) {
  return (
    <div className="quiz-list">
      {items.map((item, index) => {
        const chosen = answers[item.id];
        const number = startNumber + index;
        return (
          <div
            className="quiz-item glass-card"
            key={item.id}
            id={idPrefix ? `${idPrefix}${item.id}` : undefined}
          >
            <div className="quiz-stem">
              <span className="quiz-index num">{number}</span>
              <span>{item.stem}</span>
            </div>
            {item.type && <p className="quiz-type">{item.type}</p>}
            <div className="quiz-options" role="radiogroup" aria-label={`第 ${number} 题选项`}>
              {item.options.map((option, optionIndex) => {
                const selected = chosen === optionIndex;
                const key = OPTION_KEYS[optionIndex] ?? String(optionIndex + 1);
                return (
                  <button
                    key={`${item.id}-${optionIndex}`}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`选项 ${key}：${option}`}
                    className={`quiz-option${selected ? ' chosen' : ''}`}
                    onClick={() => onSelect(item.id, optionIndex)}
                  >
                    <span className="quiz-option-key" aria-hidden="true">
                      {key}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
