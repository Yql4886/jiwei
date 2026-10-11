import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
  durationMs: number;
}

export interface ToastOptions {
  variant?: ToastVariant;
  /** 带动作的提示会展示更久，并且支持手动关闭 */
  action?: ToastAction;
  durationMs?: number;
}

interface ToastContextValue {
  /** 队列：最多 3 条，同屏只展示队首（避免上一条还没看清就被覆盖） */
  toasts: ToastItem[];
  showToast: (message: string, options?: ToastOptions) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_QUEUE = 3;
const DEFAULT_MS = 2600;
const DANGER_MS = 5000;
const ACTION_MS = 8000;

/**
 * 页面内提示（不是系统通知）。
 * 四变体用左侧色条 + 图标表达语义，不用整块彩色底；
 * aria-live 区域由 App 渲染（danger 用 assertive，其余 polite）。
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    const variant = options?.variant ?? 'info';
    const action = options?.action;
    const durationMs =
      options?.durationMs ??
      (action ? ACTION_MS : variant === 'danger' ? DANGER_MS : DEFAULT_MS);
    idRef.current += 1;
    const item: ToastItem = { id: idRef.current, message, variant, action, durationMs };
    setToasts((prev) => [...prev, item].slice(-MAX_QUEUE));
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const head = toasts[0];
  useEffect(() => {
    if (!head) return;
    const timer = window.setTimeout(() => dismissToast(head.id), head.durationMs);
    return () => window.clearTimeout(timer);
  }, [head, dismissToast]);

  const value = useMemo(
    () => ({ toasts, showToast, dismissToast }),
    [toasts, showToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast 必须在 ToastProvider 内使用');
  return ctx;
}
