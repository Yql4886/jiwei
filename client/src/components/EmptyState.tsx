import type { ReactNode } from 'react';

interface Action {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  /**
   * 品牌插画（方案 §5.5 / P1-11）。
   * 传入的应该是「小苗 / 花盆」体系的元素 —— 通用托盘图标没有品牌感，
   * 而且和「生长」这个隐喻毫无关系。不给时才回落到通用图标。
   */
  illustration?: ReactNode;
  /** 兼容旧调用：小尺寸线性图标 */
  icon?: ReactNode;
  title: string;
  /** 必须回答「这里是什么 / 会变成什么样」，禁止只写"暂无数据" */
  description: string;
  primary?: Action;
  secondary?: Action;
}

const DEFAULT_ICON = (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h4l2 3h6l2-3h4" />
    <path d="M5 5h14l2 7v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6l2-7Z" />
  </svg>
);

export default function EmptyState({
  illustration,
  icon = DEFAULT_ICON,
  title,
  description,
  primary,
  secondary,
}: EmptyStateProps) {
  return (
    <div className="state state-empty">
      <span
        className={illustration ? 'state-illustration' : 'state-icon'}
        aria-hidden="true"
      >
        {illustration ?? icon}
      </span>
      <h2 className="state-title">{title}</h2>
      <p className="state-desc">{description}</p>
      {(primary || secondary) && (
        <div className="state-actions">
          {primary && (
            <button type="button" className="btn btn-primary" onClick={primary.onClick}>
              {primary.label}
            </button>
          )}
          {secondary && (
            <button type="button" className="btn btn-secondary" onClick={secondary.onClick}>
              {secondary.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
