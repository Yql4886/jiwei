import type { QuizQuestion } from '../types';

interface QuizQuestionsProps {
  items: QuizQuestion[];
  answers: Record<string, number>;
  onSelect: (id: string, index: number) => void;
  /** 起始题号，用于跨 section 连续编号 */
  startNumber?: number;
}

export default function QuizQuestions({
  items,
  answers,
  onSelect,
  startNumber = 1,
}: QuizQuestionsProps) {
  return (
    <div className="quiz-list">
      {items.map((item, index) => {
        const chosen = answers[item.id];
        return (
          <div className="quiz-item glass-card" key={item.id}>
            <div className="quiz-stem">
              <span className="quiz-index">{startNumber + index}</span>
              <span>{item.stem}</span>
            </div>
            {item.type && <p className="quiz-type">{item.type}</p>}
            <div className="quiz-options">
              {item.options.map((option, optionIndex) => (
                <button
                  key={`${item.id}-${optionIndex}`}
                  className={`quiz-option${chosen === optionIndex ? ' chosen' : ''}`}
                  onClick={() => onSelect(item.id, optionIndex)}
                >
                  <span className="quiz-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
