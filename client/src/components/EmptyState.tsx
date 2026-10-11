import type { ReactNode } from 'react';

interface Action {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  /** 内联 SVG 图标（不引联网图标库，也不用 emoji 充当图标） */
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
  icon = DEFAULT_ICON,
  title,
  description,
  primary,
  secondary,
}: EmptyStateProps) {
  return (
    <div className="state state-empty">
      <span className="state-icon" aria-hidden="true">
        {icon}
      </span>
      <h2 className="state-title">{title}</h2>
      <p className="state-desc">{description}</p>
      {primary && (
        <button type="button" className="btn btn-primary btn-block" onClick={primary.onClick}>
          {primary.label}
        </button>
      )}
      {secondary && (
        <button type="button" className="btn btn-ghost btn-block" onClick={secondary.onClick}>
          {secondary.label}
        </button>
      )}
    </div>
  );
}
