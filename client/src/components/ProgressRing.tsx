import type { ReactNode } from 'react';

interface ProgressRingProps {
  /** SVG 坐标系边长（内部比例基准） */
  size?: number;
  /** 视觉尺寸（CSS 值）。不给则用 `${size}px`。
      传 rem 可让圆环随字体放大一起变 —— 200% 字号下环内的数字会大一倍，
      环不跟着长就会被撑破（方案 §9.4「200% 字号不横向滚动、不裁切」）。 */
  box?: string;
  stroke?: number;
  progress: number;
  /** 无障碍名称，例如「专注剩余 18 分 42 秒」 */
  label?: string;
  role?: 'img' | 'timer' | 'progressbar';
  /** 刷新恢复计时的那一帧：禁用过渡，避免环从 0% 转过去 */
  resuming?: boolean;
  className?: string;
  children?: ReactNode;
}

export default function ProgressRing({
  size = 84,
  box,
  stroke = 7,
  progress,
  label,
  role = 'img',
  resuming = false,
  className,
  children,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const offset = circumference * (1 - clamped);
  const visual = box ?? `${size}px`;

  return (
    <div
      className={`progress-ring${resuming ? ' resuming' : ''}${className ? ` ${className}` : ''}`}
      style={{ width: visual, height: visual }}
      role={label ? role : undefined}
      aria-label={label}
      aria-valuemin={label && role === 'progressbar' ? 0 : undefined}
      aria-valuemax={label && role === 'progressbar' ? 100 : undefined}
      aria-valuenow={label && role === 'progressbar' ? Math.round(clamped * 100) : undefined}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%" aria-hidden="true">
        <circle
          className="progress-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="progress-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring-content">{children}</div>
    </div>
  );
}
