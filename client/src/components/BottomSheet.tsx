import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { registerBackHandler } from '../lib/backButton';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /**
   * 是否允许点遮罩关闭。默认允许；
   * 进行中的提交（保存中/交卷中/删除中）必须传 false，
   * 否则用户能在上传途中把弹层点掉，留下半条数据。
   */
  dismissOnOverlay?: boolean;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 底部弹层。
 *
 * iOS 的原生 Sheet 自带无障碍，**Web 的必须自己写**（方案 §3.3 / §5.6）：
 *   role="dialog" + aria-modal + aria-labelledby
 *   + Escape 关闭 + Tab 焦点陷阱 + 关闭后焦点回归触发元素
 * 这些在改造前一样都没有（只有关闭按钮有 aria-label）。
 */
export default function BottomSheet({
  open,
  title,
  onClose,
  children,
  dismissOnOverlay = true,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  /* 弹层打开时锁住背后的页面：手指在遮罩上滑动不会把底层列表一起带走 */
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  /* Android 返回键先关弹层（而不是退出 App）。保存中不可关闭时让返回键穿过去 */
  useEffect(() => {
    if (!open || !dismissOnOverlay) return;
    return registerBackHandler(() => {
      onClose();
      return true;
    });
  }, [open, dismissOnOverlay, onClose]);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = (document.activeElement as HTMLElement | null) ?? null;

    const sheet = sheetRef.current;
    const focusables = () =>
      sheet
        ? Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
            (el) => el.offsetParent !== null || el === document.activeElement
          )
        : [];

    // 焦点移入弹层：优先第一个可聚焦元素，否则面板本身
    const first = focusables()[0];
    (first ?? sheet)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        /* 保存中 / 交卷中不能关：与遮罩点击保持同一规则 */
        if (!dismissOnOverlay) return;
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      // 焦点陷阱：首尾循环，且不允许逃到弹层外
      if (event.shiftKey) {
        if (active === firstEl || !sheet?.contains(active)) {
          event.preventDefault();
          lastEl.focus();
        }
      } else if (active === lastEl || !sheet?.contains(active)) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      // 焦点回归触发元素
      restoreRef.current?.focus?.();
    };
  }, [open, onClose, dismissOnOverlay]);

  if (!open) return null;

  /* 挂到 body：路由容器做了 transform 动画（即使停在 identity 矩阵）会成为
     position:fixed 的包含块，弹层会被裁在页面区域里、盖不住底部页签。 */
  return createPortal(
    <div
      className="sheet-overlay"
      onClick={dismissOnOverlay ? onClose : undefined}
      data-dismiss={dismissOnOverlay ? 'true' : 'false'}
    >
      <div
        className="sheet"
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="关闭">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
