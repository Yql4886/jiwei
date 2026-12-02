import { Capacitor } from '@capacitor/core';

export function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

export function nativePlatform(): string {
  return Capacitor.getPlatform();
}

/**
 * 原生壳里的状态栏。Web 端是 no-op。
 *
 * ⚠️ 两处与直觉相反、都在 PDVM00 / Android 11 真机上量过的坑：
 *
 * 1) **Style 的名字是反的**：Capacitor 的 `Style.Dark` = 「配深色背景的浅色图标」，
 *    `Style.Light` = 「配浅色背景的深色图标」。实测：style=DARK 时状态栏图标是白色，
 *    style=LIGHT 时是黑色。所以浅色主题要传 LIGHT、深色主题要传 DARK。
 *    传反了的表现就是「浅色模式状态栏图标看不见」（方案 P1-09 的一半）。
 *
 * 2) **setBackgroundColor 在 Android 11 上无效**：调用返回成功，但状态栏固定是
 *    #303030 的灰条，和页面底色（#0E1414 / #F7F9F9）对不上。改用 overlay=true，
 *    让 WebView 铺到状态栏下面，状态栏显示的就是页面自身的底色，永远同色。
 *    代价是页面要自己算顶部安全区（见 theme.css 的 --safe-top）。
 */
export async function applyNativeStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    if (nativePlatform() === 'android') {
      await StatusBar.setOverlaysWebView({ overlay: true });
    }
  } catch {
    /* 插件缺失或原生调用失败时静默降级，不影响 Web 功能 */
  }
}
