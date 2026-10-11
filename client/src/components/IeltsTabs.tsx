import { useNavigate } from 'react-router-dom';

export type IeltsPart = 'reading' | 'listening' | 'writing' | 'speaking';

const PARTS: { key: IeltsPart; label: string; to: string }[] = [
  { key: 'reading', label: '阅读', to: '/english/ielts/reading' },
  { key: 'listening', label: '听力', to: '/english/ielts/listening' },
  { key: 'writing', label: '写作', to: '/english/ielts/writing' },
  { key: 'speaking', label: '口语', to: '/english/ielts/speaking' },
];

/**
 * 雅思四科的平级切换（方案 §2.4「层级扁平化」）。
 *
 * 原来四科是四个平级路由，想换科目必须先退回雅思首页（英语 → 雅思 → 科目，3 跳）。
 * 现在每一科页面顶部都有这条 tab，**换科目不必回首页**，
 * 从英语到任意一科最多 2 跳。路由没有改动，因此已有深链与浏览器历史都不失效。
 */
export default function IeltsTabs({ current }: { current?: IeltsPart }) {
  const navigate = useNavigate();

  return (
    <div className="segmented" role="tablist" aria-label="雅思科目">
      {PARTS.map((part) => (
        <button
          key={part.key}
          type="button"
          role="tab"
          aria-selected={current === part.key}
          className={current === part.key ? 'active' : ''}
          onClick={() => navigate(part.to)}
        >
          {part.label}
        </button>
      ))}
    </div>
  );
}
