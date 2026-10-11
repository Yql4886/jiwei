import { useState } from 'react';
import InlineBanner from './InlineBanner';
import {
  permissionCopy,
  type PermissionKind,
  type PermissionSubject,
} from '../lib/permission';

interface PermissionNoticeProps {
  kind: PermissionKind;
  subject: PermissionSubject;
  /** 用户拒绝 / 暂时性错误时的重新申请 */
  onRetry?: () => void;
  /** 降级继续（只记时长 / 只计时不录音） */
  onFallback?: () => void;
  /** 已降级过就不再显示（避免一直占屏） */
  className?: string;
}

/**
 * 权限失败三分支提示。
 * 三支的**原因**与**下一步**都必须不同（测试方案 TC-RISK-034）：
 *   非安全上下文 → 教开 HTTPS，重试无用，因此主按钮不是「重试」
 *   设备不支持   → 只给降级继续
 *   用户拒绝     → 教改站点设置，然后重新申请
 */
export default function PermissionNotice({
  kind,
  subject,
  onRetry,
  onFallback,
  className,
}: PermissionNoticeProps) {
  const [showHowTo, setShowHowTo] = useState(false);
  const copy = permissionCopy(kind, subject);
  const primaryIsHowTo = copy.primary === 'howto';

  return (
    <div className={className}>
      <InlineBanner
        variant="warn"
        title={copy.title}
        actions={
          <>
            {primaryIsHowTo ? (
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setShowHowTo((v) => !v)}
                aria-expanded={showHowTo}
              >
                {copy.primaryLabel}
              </button>
            ) : (
              onRetry && (
                <button type="button" className="btn btn-ghost btn-small" onClick={onRetry}>
                  {copy.primaryLabel}
                </button>
              )
            )}
            {onFallback && (
              <button type="button" className="btn btn-ghost btn-small" onClick={onFallback}>
                {copy.fallbackLabel}
              </button>
            )}
          </>
        }
      >
        {copy.body}
        {showHowTo && (
          <ul className="permission-howto">
            <li>
              方式一：给这台机器配一个 HTTPS 证书，用 <code>https://</code> 打开积微。
            </li>
            <li>
              方式二（Android 调试）：<code>adb reverse tcp:5173 tcp:5173</code>，然后手机浏览器打开{' '}
              <code>http://localhost:5173</code>——localhost 属于安全上下文。
            </li>
            <li>方式三：在电脑本机浏览器里用 <code>http://localhost</code> 打开，权限可用。</li>
            <li>注意：这个问题重试不会好，换了地址才有效。</li>
          </ul>
        )}
      </InlineBanner>
    </div>
  );
}
