import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';

export interface ViewerPage {
  page: number;
  url: string;
}

interface ImageViewerProps {
  pages: ViewerPage[];
  startIndex: number;
  title?: string;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/**
 * 真题页面查看器（P1-02）。
 *
 * 为什么自己写而不开 WebView 缩放：Capacitor 的 `android.zoomEnabled` 默认 false，
 * 打开它会**全站**生效（输入框、弹层都会被误缩放）；项目里只需要「看真题」这一处能放大。
 * 所以这里在页面内做 transform，不动 WebView 配置。
 *
 * 交互：双指缩放 / 双击 2× / 放大后拖动 / 左右滑动翻页 / 键盘 Esc 关闭、←→ 翻页。
 * 页面图是 150 dpi 灰度，放大到 4× 仍然够读（3200px 宽的图在 360 CSS px 屏上）。
 */
export default function ImageViewer({ pages, startIndex, title, onClose }: ImageViewerProps) {
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startIndex), pages.length - 1));
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<{
    startDist: number;
    startScale: number;
    startX: number;
    startY: number;
    origin: { x: number; y: number };
    moved: boolean;
    twoFinger: boolean;
  } | null>(null);
  const lastTapRef = useRef<{ at: number; x: number; y: number } | null>(null);

  const current = pages[index];

  const reset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    pointersRef.current.clear();
    gestureRef.current = null;
  }, []);

  const go = useCallback(
    (delta: number) => {
      setIndex((prev) => {
        const next = Math.min(pages.length - 1, Math.max(0, prev + delta));
        return next;
      });
      reset();
    },
    [pages.length, reset]
  );

  /* 打开时锁住背景滚动，关闭时恢复；否则查看器下面的页面会跟着手指滚 */
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  /* 预加载相邻页：翻页时不再等图 */
  useEffect(() => {
    for (const delta of [1, -1]) {
      const next = pages[index + delta];
      if (next) {
        const image = new Image();
        image.src = next.url;
      }
    }
  }, [index, pages]);

  const clampOffset = useCallback((next: { x: number; y: number }, nextScale: number) => {
    const node = surfaceRef.current;
    if (!node || nextScale <= 1) return { x: 0, y: 0 };
    const limitX = (node.clientWidth * (nextScale - 1)) / 2;
    const limitY = (node.clientHeight * (nextScale - 1)) / 2;
    return {
      x: Math.max(-limitX, Math.min(limitX, next.x)),
      y: Math.max(-limitY, Math.min(limitY, next.y)),
    };
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const points = [...pointersRef.current.values()];
    if (points.length === 1) {
      gestureRef.current = {
        startDist: 0,
        startScale: scale,
        startX: points[0].x,
        startY: points[0].y,
        origin: offset,
        moved: false,
        twoFinger: false,
      };
    } else if (points.length === 2) {
      const dist = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      gestureRef.current = {
        startDist: dist,
        startScale: scale,
        startX: (points[0].x + points[1].x) / 2,
        startY: (points[0].y + points[1].y) / 2,
        origin: offset,
        moved: true,
        twoFinger: true,
      };
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = gestureRef.current;
    const points = [...pointersRef.current.values()];

    if (points.length === 2 && gesture?.twoFinger) {
      const dist = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (gesture.startDist > 0) {
        const nextScale = Math.max(
          MIN_SCALE,
          Math.min(MAX_SCALE, (gesture.startScale * dist) / gesture.startDist)
        );
        setScale(nextScale);
        setOffset(clampOffset(offset, nextScale));
      }
      return;
    }

    if (points.length === 1 && gesture && !gesture.twoFinger && scale > 1) {
      const dx = points[0].x - gesture.startX;
      const dy = points[0].y - gesture.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) gesture.moved = true;
      setOffset(clampOffset({ x: gesture.origin.x + dx, y: gesture.origin.y + dy }, scale));
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    const points = [...pointersRef.current.values()];
    const wasSingle = pointersRef.current.size === 1 && !gesture?.twoFinger;
    const startX = gesture?.startX ?? 0;
    pointersRef.current.delete(event.pointerId);

    if (wasSingle && gesture && !gesture.moved && scale === 1) {
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 48) {
        go(dx < 0 ? 1 : -1);
        return;
      }
      /* 双击放大 / 复位 */
      const now = Date.now();
      const last = lastTapRef.current;
      if (last && now - last.at < 320 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 30) {
        setScale((prev) => (prev > 1 ? 1 : 2));
        setOffset({ x: 0, y: 0 });
        lastTapRef.current = null;
        return;
      }
      lastTapRef.current = { at: now, x: event.clientX, y: event.clientY };
    }

    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
      /* 松手时若已被捏到小于 1，回弹 */
      setScale((prev) => (prev < 1.02 ? 1 : prev));
      if (scale < 1.02) setOffset({ x: 0, y: 0 });
    } else if (pointersRef.current.size === 1) {
      const [remaining] = [...pointersRef.current.values()];
      gestureRef.current = {
        startDist: 0,
        startScale: scale,
        startX: remaining.x,
        startY: remaining.y,
        origin: offset,
        moved: true,
        twoFinger: false,
      };
    }
  };

  const indicator = useMemo(() => `${index + 1} / ${pages.length}`, [index, pages.length]);

  return createPortal(
    <div className="image-viewer" role="dialog" aria-modal="true" aria-label={title ? `${title} 页面查看` : '页面查看'}>
      <div className="image-viewer-bar">
        <span className="image-viewer-title">
          {title ? `${title} · ` : ''}第 {current.page} 页
        </span>
        <button type="button" className="image-viewer-close" onClick={onClose} aria-label="关闭查看器">
          <X size={20} />
        </button>
      </div>

      <div
        ref={surfaceRef}
        className={`image-viewer-surface${scale > 1 ? ' zoomed' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <img
          src={current.url}
          alt={`${title ?? '真题'} 第 ${current.page} 页`}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
        />
      </div>

      <button
        type="button"
        className="image-viewer-nav prev"
        onClick={() => go(-1)}
        disabled={index === 0}
        aria-label="上一页"
      >
        <ChevronLeft size={22} />
      </button>
      <button
        type="button"
        className="image-viewer-nav next"
        onClick={() => go(1)}
        disabled={index === pages.length - 1}
        aria-label="下一页"
      >
        <ChevronRight size={22} />
      </button>

      <div className="image-viewer-foot">
        <span className="image-viewer-count num">{indicator}</span>
        <span className="image-viewer-hint">
          <ZoomIn size={14} aria-hidden="true" /> 双指缩放 · 双击放大 · 左右滑动翻页
        </span>
      </div>
    </div>,
    document.body
  );
}
