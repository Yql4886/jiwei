import type { ReactNode } from 'react';

/**
 * 内联提示条：图标 + 文字 + 动作 三重编码。
 * 变体与实测依据见 docs/UI-方案-iOS风格.md §6.7：
 *   warn  底 --warn-bg（#FFF0DB），图标必须用 --orange-text（4.76）
 *         —— 用 --orange-fill 只有 1.96，会被底色吃掉
 *   danger 底 --danger-bg
 *   offline 与 warn 同底，用于全局离线横幅
 */
export type BannerVariant = 'warn' | 'danger' | 'offline';

interface InlineBannerProps {
  variant?: BannerVariant;
  title?: string;
  children: ReactNode;
  /** 动作按钮（small 尺寸） */
  actions?: ReactNode;
  /** 可关闭时才给 */
  onDismiss?: () => void;
}

function BannerIcon({ variant }: { variant: BannerVariant }) {
  if (variant === 'offline') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 8.8a16 16 0 0 1 20 0M5 12.3a11 11 0 0 1 14 0M8.5 15.8a6 6 0 0 1 7 0M12 19h.01" />
        <path d="m3 3 18 18" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </svg>
  );
}

export default function InlineBanner({
  variant = 'warn',
  title,
  children,
  actions,
  onDismiss,
}: InlineBannerProps) {
  return (
    <div
      className={`banner banner-${variant}`}
      role={variant === 'danger' ? 'alert' : 'status'}
      aria-live={variant === 'danger' ? 'assertive' : 'polite'}
    >
      <span className="banner-icon" aria-hidden="true">
        <BannerIcon variant={variant} />
      </span>
      <div className="banner-body">
        {title && <strong className="banner-title">{title}</strong>}
        <div className="banner-text">{children}</div>
        {actions && <div className="banner-actions">{actions}</div>}
      </div>
      {onDismiss && (
        <button type="button" className="icon-button" onClick={onDismiss} aria-label="关闭提示">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
