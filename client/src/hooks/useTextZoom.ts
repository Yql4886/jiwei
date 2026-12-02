import { useEffect } from 'react';

/**
 * 把「系统字体放大」这件事告诉 CSS。
 *
 * 为什么需要它（2026-11-25 在 PDVM00 / Android 11 上量出来的事实）：
 * Android WebView 的字体放大（设置里的「字体大小」，即 `textZoom`）**只放大文字，
 * 不放大 rem 长度**。同一次测量里：
 *   getComputedStyle(html).fontSize = 32px   （文字确实放大了 2 倍）
 *   一个 width:1rem 的探针            = 16px  （rem 长度没放大）
 * 所以：
 *   · `@media (max-width: 21rem)` 之类的 rem 断点**不会**因为字体放大而命中；
 *   · 容器查询也判断不出来（容器宽度不变）；
 *   · 环宽、格子宽这些 rem 长度也不会变，只有文字撑出去。
 * 结论：只有 JS 能测出来 —— 比较「computed 根字号」与「1rem 实际像素」是否脱节。
 *
 * 命中后给 <html> 打 `data-textzoom="lg"`，由 CSS 出「大字模式」的排版
 * （指标条转纵向、习惯行让位给名称、连续天数 chip 收起）。
 * 浏览器里用 CDP `Page.setFontSizes` 时两者会一起放大（比值 ≈1），走的是另一条路
 * （rem 断点自己会命中），不会重复触发。
 */
export function useTextZoom(): void {
  useEffect(() => {
    const apply = () => {
      const root = document.documentElement;
      const computed = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
      const probe = document.createElement('span');
      probe.style.cssText =
        'position:absolute;left:-9999px;top:0;width:1rem;height:1rem;pointer-events:none;visibility:hidden';
      root.appendChild(probe);
      const remPx = probe.getBoundingClientRect().width || 16;
      probe.remove();
      /* 文字比 rem 长度至少大 1.4 倍 → 说明是 textZoom 型放大 */
      root.dataset.textzoom = computed >= remPx * 1.4 ? 'lg' : 'sm';
    };
    apply();
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, []);
}
