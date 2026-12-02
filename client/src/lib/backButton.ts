/**
 * Android 返回键的「最近消费」栈 + 路由层级策略。
 *
 * 规则（对应《优化方向建议》D-11 / R-11）：
 * 1. 谁最后打开谁最先响应：弹层（BottomSheet）、进行中的跑步等页面守卫优先；
 * 2. **二级页逐级回退**，按路由层级回，不按浏览历史回 ——
 *    浏览历史里可能夹着别的 Tab（今日 → 设置 → 今日 → 统计），按历史回会退到"上一个看过的页面"，
 *    用户会觉得"返回键乱跳"；
 * 3. 已经在某个 Tab 首页时，再按返回**不退出**，先提示「再按一次退出」；
 *    2 秒内再按一次才真正退出 App。
 */

type BackHandler = () => boolean;

const handlers: BackHandler[] = [];

export function registerBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
  };
}

function consumeTopBack(): boolean {
  const handler = handlers[handlers.length - 1];
  return handler ? handler() : false;
}

/** 页面内的返回按钮也走同一套守卫：返回 true = 已被页面处理，不要再导航 */
export function consumeBackGuard(): boolean {
  return consumeTopBack();
}

/* ---------------- 路由层级 ---------------- */

export const TAB_ROOTS = ['/', '/run', '/english', '/habits', '/stats'] as const;

export type TabRoot = (typeof TAB_ROOTS)[number];

export function isTabRoot(pathname: string): boolean {
  return (TAB_ROOTS as readonly string[]).includes(pathname);
}

/** 每个二级页的父级：这就是"逐级回退"的层级表 */
const PARENT: Record<string, string> = {
  '/settings': '/',
  '/timer': '/',
  '/run/history': '/run',
  '/english/dict': '/english',
  '/english/exam': '/english',
  '/english/ielts': '/english',
  '/english/ielts/reading': '/english/ielts',
  '/english/ielts/listening': '/english/ielts',
  '/english/ielts/writing': '/english/ielts',
  '/english/ielts/speaking': '/english/ielts',
};

/** 最近停留过的 Tab 首页：设置页这类"从任意 Tab 进来"的页面回到这里 */
let lastTabRoot: TabRoot | null = null;

export function noteRoute(pathname: string): void {
  if (isTabRoot(pathname)) lastTabRoot = pathname as TabRoot;
}

export function currentTabRoot(): TabRoot {
  return lastTabRoot ?? '/';
}

/**
 * 返回键应该去哪里。
 * - 返回 string：导航到这个路由；
 * - 返回 null：已经在 Tab 首页，进入「再按一次退出」流程。
 */
export function resolveBackTarget(pathname: string): string | null {
  if (isTabRoot(pathname)) return null;

  if (pathname === '/settings' || pathname === '/timer') {
    // 从哪个 Tab 进来的就回哪个 Tab（顶栏齿轮在每个 Tab 首页都有）
    return currentTabRoot();
  }

  // 动态二级路由：跑步记录详情 / 模考答题 / 成绩页
  if (/^\/run\/\d+$/.test(pathname)) return '/run/history';
  if (/^\/english\/exam\/[^/]+$/.test(pathname)) return '/english/exam';
  if (/^\/english\/attempt\/\d+$/.test(pathname)) return '/english/exam';
  if (/^\/english\/ielts\/listening\/paper\/[^/]+$/.test(pathname)) return '/english/ielts/listening';
  if (/^\/english\/ielts\/attempt\/\d+$/.test(pathname)) return '/english/ielts';

  if (PARENT[pathname]) return PARENT[pathname];

  // 不认识的路由：退回最近停留的 Tab 首页，而不是退出 App
  return currentTabRoot();
}

/* ---------------- 原生返回键监听 ---------------- */

export interface BackNavigationDeps {
  /** 当前路由（每次按键时重新读，不能用闭包里的旧值） */
  getPath: () => string;
  navigate: (path: string) => void;
  /** 第一次在 Tab 首页按返回时的提示（"再按一次退出"） */
  onExitHint: () => void;
}

/** 2 秒内连按两次返回才算「真的要退出」 */
const EXIT_WINDOW_MS = 2000;

export async function installBackButton(deps: BackNavigationDeps): Promise<() => void> {
  const { Capacitor } = await import('@capacitor/core');
  if (!Capacitor.isNativePlatform()) return () => {};

  const { App } = await import('@capacitor/app');
  let exitArmedAt = 0;

  const listener = await App.addListener('backButton', () => {
    // 1) 弹层 / 页面守卫优先（进行中的跑步会弹确认框）
    if (consumeTopBack()) return;

    // 2) 按路由层级回退，不看浏览历史
    const target = resolveBackTarget(deps.getPath());
    if (target) {
      exitArmedAt = 0;
      deps.navigate(target);
      return;
    }

    // 3) 已经在 Tab 首页：两次连按才退出
    const now = Date.now();
    if (now - exitArmedAt < EXIT_WINDOW_MS) {
      void App.exitApp();
      return;
    }
    exitArmedAt = now;
    deps.onExitHint();
  });

  return () => {
    void listener.remove();
  };
}
