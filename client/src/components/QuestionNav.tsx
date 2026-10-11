import { useEffect, useMemo, useState } from 'react';
import BottomSheet from './BottomSheet';

const OPTION_KEYS = 'ABCDEFGH';

interface QuestionNavProps {
  /** 按显示顺序排列的题目 id（索引 + 1 就是题号） */
  ids: string[];
  answers: Record<string, number>;
  currentId?: string | null;
  onJump: (id: string) => void;
}

/**
 * 67 题的三态题号导航（方案 §4.4.3）。
 *
 * 三态用**四重编码**而不是只靠颜色：
 *   已答 = 蓝底 + 底部横条    未答 = 灰底    当前 = 2px 蓝边框 + 加粗
 * 每格 ≥44×44，320px 下自动 6 列，永不横向滚动。
 * 另外给「已答 32 · 未答 35」用等宽数字，并支持一键跳到第一道未答。
 */
export default function QuestionNav({ ids, answers, currentId, onJump }: QuestionNavProps) {
  const [open, setOpen] = useState(false);

  const answered = useMemo(
    () => ids.filter((id) => typeof answers[id] === 'number').length,
    [ids, answers]
  );
  const firstUnanswered = ids.find((id) => typeof answers[id] !== 'number') ?? null;

  return (
    <>
      <div className="qnav-bar">
        <span className="qnav-summary num">
          已答 {answered}/{ids.length} · 未答 {ids.length - answered}
        </span>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setOpen(true)}>
          题号
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          disabled={!firstUnanswered}
          onClick={() => firstUnanswered && onJump(firstUnanswered)}
        >
          跳到第一道未答
        </button>
      </div>

      <BottomSheet
        open={open}
        title={`题号导航（已答 ${answered}/${ids.length}）`}
        onClose={() => setOpen(false)}
      >
        <div className="qnav-grid" role="group" aria-label="题号导航">
          {ids.map((id, index) => {
            const chosen = answers[id];
            const isAnswered = typeof chosen === 'number';
            const isCurrent = id === currentId;
            const state = isAnswered ? `已作答，选 ${OPTION_KEYS[chosen] ?? '?'}` : '未作答';
            return (
              <button
                key={id}
                type="button"
                className={`qnav-cell${isAnswered ? ' done' : ''}${isCurrent ? ' cur' : ''}`}
                aria-current={isCurrent ? 'true' : undefined}
                aria-label={`第 ${index + 1} 题，${state}${isCurrent ? '，当前题' : ''}`}
                onClick={() => {
                  onJump(id);
                  setOpen(false);
                }}
              >
                <span className="num">{index + 1}</span>
              </button>
            );
          })}
        </div>
        <p className="field-hint">
          底色 = 已答，蓝框 = 当前题，空心 = 未答。共 <span className="num">{ids.length}</span> 题，未答{' '}
          <span className="num">{ids.length - answered}</span> 题。
        </p>
      </BottomSheet>
    </>
  );
}

/**
 * 跟踪「当前题」：监听 id 为 `q-<题目id>` 的元素，取最靠近视口上部的那道题。
 * 页面需要给每道题的容器加上这个 id（QuizQuestions 的 idPrefix 负责）。
 */
export function useCurrentQuestion(ids: string[]): string | null {
  const [currentId, setCurrentId] = useState<string | null>(ids[0] ?? null);
  const key = ids.join(',');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || ids.length === 0) return;
    const elements = ids
      .map((id) => document.getElementById(`q-${id}`))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setCurrentId(visible[0].target.id.slice(2));
      },
      { rootMargin: '-15% 0px -65% 0px' }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return currentId;
}
