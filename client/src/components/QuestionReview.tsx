import type { AttemptDetailItem, QuestionDetail } from '../types';

interface QuestionReviewProps {
  questions: QuestionDetail[];
  detail: AttemptDetailItem[];
}

/** 交卷回看：按 section 分组，标出你选的与正确答案，并给解析 */
export default function QuestionReview({ questions, detail }: QuestionReviewProps) {
  const byId = new Map(detail.map((item) => [item.id, item]));
  const groups = new Map<string, QuestionDetail[]>();
  for (const question of questions) {
    const list = groups.get(question.sectionTitle) ?? [];
    list.push(question);
    groups.set(question.sectionTitle, list);
  }

  let counter = 1;

  return (
    <>
      {[...groups.entries()].map(([title, items]) => (
        <section className="section" key={title}>
          <div className="section-head">
            <h2>{title}</h2>
            <span className="muted">
              {items.filter((question) => byId.get(question.id)?.correct).length}/{items.length} 正确
            </span>
          </div>
          <div className="quiz-list">
            {items.map((question) => {
              const record = byId.get(question.id);
              const yours = record?.yours ?? null;
              const isCorrect = record?.correct ?? false;
              const number = counter++;
              return (
                <div
                  className={`quiz-item glass-card review ${isCorrect ? 'ok' : yours === null ? 'skipped' : 'bad'}`}
                  key={question.id}
                >
                  <div className="quiz-stem">
                    <span className="quiz-index">{number}</span>
                    <span>{question.stem}</span>
                  </div>
                  <div className="quiz-options">
                    {question.options.map((option, index) => {
                      const isAnswer = index === question.answer;
                      const isYours = index === yours;
                      const state = isAnswer ? ' right' : isYours ? ' wrong' : '';
                      return (
                        <div className={`quiz-option${state}`} key={`${question.id}-${index}`}>
                          <span className="quiz-option-key">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                          {isAnswer && <em className="quiz-tag">正确答案</em>}
                          {isYours && !isAnswer && <em className="quiz-tag">你选的</em>}
                        </div>
                      );
                    })}
                  </div>
                  <p className="quiz-explanation">
                    {yours === null ? '未作答 · ' : ''}
                    解析：{question.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
