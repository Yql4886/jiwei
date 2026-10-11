import BottomSheet from './BottomSheet';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * 应用内确认弹层。
 * 不用 `window.confirm` —— 原生弹窗在嵌入式预览 / 受控 WebView 里会被静默拦截，
 * confirm() 直接返回 false，表现就是"点了删除没反应"。
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = '确认删除',
  cancelText = '取消',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    /* busy 时禁止点遮罩关闭：删除进行中被误关会留下不确定状态 */
    <BottomSheet open={open} title={title} onClose={onCancel} dismissOnOverlay={!busy}>
      <p className="confirm-message">{message}</p>
      <div className="sheet-actions">
        <button className="btn btn-ghost btn-block" onClick={onCancel} disabled={busy}>
          {cancelText}
        </button>
        <button
          className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? '处理中…' : confirmText}
        </button>
      </div>
    </BottomSheet>
  );
}
