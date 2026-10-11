import type { ReactNode } from 'react';

/**
 * 错误态（区块级或页面级）。
 *
 * 规则（docs/UI-方案-iOS风格.md §5.2）：
 *  ①先说结论 ②再说原因（分类到用户能处置的粒度）③最后给动作
 *  禁止出现表名/堆栈/路径/err.message 原文；禁止只弹 toast 就结束。
 */
export type ErrorKind = 'timeout' | 'offline' | 'server' | 'invalid' | 'unknown';

interface ErrorStateProps {
  kind?: ErrorKind;
  /** 覆盖标题 */
  title?: string;
  /** 覆盖正文（一般由 useSubmit 的 error 传入） */
  message?: string;
  /** 数据去向说明，例如「你的数据存在本机数据库里，这次失败不会丢」 */
  hint?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** 次动作：返回列表 / 返回今日页 */
  secondary?: { label: string; onClick: () => void };
  children?: ReactNode;
}

const PRESET: Record<ErrorKind, { title: string; message: string }> = {
  timeout: {
    title: '连不上服务器',
    message: '服务器没在限时内响应。重试即可，已经保存在本机的内容不受影响。',
  },
  offline: {
    title: '没有网络',
    message: '请检查 Wi-Fi 或移动数据。已保存在本机的内容不受影响。',
  },
  server: {
    title: '服务器内部错误',
    message: '请稍后重试。你的数据存在本机数据库里，这次失败不会丢。',
  },
  invalid: {
    title: '这次操作没能完成',
    message: '请检查填写的内容后重试。',
  },
  unknown: {
    title: '出了点问题',
    message: '这次操作没能完成，可以重试。',
  },
};

function iconFor(kind: ErrorKind) {
  if (kind === 'offline') {
    return (
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 8.8a16 16 0 0 1 20 0M5 12.3a11 11 0 0 1 14 0M8.5 15.8a6 6 0 0 1 7 0M12 19h.01" />
        <path d="m3 3 18 18" />
      </svg>
    );
  }
  if (kind === 'timeout') {
    return (
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </svg>
  );
}

export default function ErrorState({
  kind = 'unknown',
  title,
  message,
  hint,
  onRetry,
  retryLabel = '重试',
  secondary,
  children,
}: ErrorStateProps) {
  const preset = PRESET[kind];
  return (
    <div className="state state-error" role="alert">
      <span className="state-icon state-icon-error" aria-hidden="true">
        {iconFor(kind)}
      </span>
      <h2 className="state-title">{title ?? preset.title}</h2>
      <p className="state-desc">{message ?? preset.message}</p>
      {hint && <p className="state-hint">{hint}</p>}
      {children}
      <div className="state-actions">
        {onRetry && (
          <button type="button" className="btn btn-primary btn-block" onClick={onRetry}>
            {retryLabel}
          </button>
        )}
        {secondary && (
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={secondary.onClick}
          >
            {secondary.label}
          </button>
        )}
      </div>
    </div>
  );
}
