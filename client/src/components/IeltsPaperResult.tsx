import { CheckCircle2, ChevronRight, XCircle } from 'lucide-react';
import type { IeltsPaperItemResult } from '../types';

/**
 * 真题判分结果的两块展示，**结果页与历史记录页共用**。
 *
 * 之前只有交卷那一刻能看到 40 格对错与逐题明细，历史记录里只剩一个 Band；
 * 抽成组件后，「回看某次真题」与「刚交卷」看到的是同一份东西。
 */

export function PaperScoreGrid({
  items,
  practice,
}: {
  items: IeltsPaperItemResult[];
  practice?: boolean;
}) {
  return (
    <div className="paper-result-grid">
      {items.map((item) => (
        <span
          key={item.no}
          className={`paper-result-cell${
            practice ? ' practice' : item.correct ? ' ok' : item.nearMiss ? ' near' : ''
          }`}
          title={`第 ${item.no} 题：${item.yours || '未答'}${
            item.answers.length ? `；正确 ${item.answers[0]}` : ''
          }`}
        >
          {item.no}
        </span>
      ))}
    </div>
  );
}

export function PaperReviewList({
  items,
  practice,
  onJump,
}: {
  items: IeltsPaperItemResult[];
  practice?: boolean;
  /** 传入后每行可点：跳到这道题所在的那一节页面 */
  onJump?: (questionNo: number) => void;
}) {
  return (
    <div className="paper-review">
      {items.map((item) => {
        const row = (
          <>
            <span className="paper-review-no">{item.no}</span>
            <span className="paper-review-yours">
              {practice ? null : item.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              {item.yours || '（未答）'}
            </span>
            <span className="paper-review-answer">
              {item.answers.length === 0
                ? ''
                : item.correct
                  ? ''
                  : `正确：${item.answers.join(' / ')}`}
              {!item.correct && item.nearMiss ? '（拼写差一个字母）' : ''}
            </span>
          </>
        );

        if (!onJump) {
          return (
            <div
              key={item.no}
              className={`paper-review-row${practice ? ' practice' : item.correct ? ' ok' : ''}`}
            >
              {row}
            </div>
          );
        }

        return (
          <button
            key={item.no}
            type="button"
            className={`paper-review-row jumpable${practice ? ' practice' : item.correct ? ' ok' : ''}`}
            onClick={() => onJump(item.no)}
            aria-label={`第 ${item.no} 题，跳到题目页`}
          >
            {row}
            <ChevronRight size={14} className="paper-review-jump" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

/** 1–40 题 → 第几节（雅思听力固定 10 题一节：1–10 / 11–20 / 21–30 / 31–40） */
export function sectionOfQuestion(questionNo: number): number {
  return Math.min(4, Math.max(1, Math.ceil(questionNo / 10)));
}
