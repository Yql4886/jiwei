/**
 * 运行环境兼容层。
 *
 * 背景：App 内的数据库是 PGlite（浏览器里的 Postgres），它依赖比较新的 WebView。
 * 真机实测：**PDVM00 / Android 11 / WebView 97** 上页面能开，但接口全部失败，
 * 用户看到的是散落的「今天的汇总没能加载」——不知道是自己手机太旧。
 *
 * 这里做两件事：
 * 1. 把环境信息（WebView 主版本、OPFS 是否可用、是否原生壳）显式读出来；
 * 2. 给出「这个环境能不能正常用」的判断与面向用户的说明文案。
 */

export interface RuntimeInfo {
  /** 是否在 Capacitor 原生壳里 */
  native: boolean;
  /** Chromium/WebView 主版本号；解析不出来时为 null */
  chromium: number | null;
  /** 是否有 OPFS（navigator.storage.getDirectory） */
  opfs: boolean;
  /** 用户能照着做的说明 */
  advice: string | null;
}

/** PGlite 在我们这套用法下需要的最低 Chromium 版本（实测 97 跑不起来） */
export const MIN_CHROMIUM = 102;

export function readRuntime(): RuntimeInfo {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const native = /Capacitor|; wv\)/i.test(ua) && /Android/i.test(ua);

  let chromium: number | null = null;
  const chrome = ua.match(/(?:Chrome|Chromium|CrMo)\/(\d+)/);
  if (chrome) chromium = Number(chrome[1]);
  else {
    // 原生壳里 WebView 的 UA 有时只有 "Version/4.0 Chrome/xx"，上面已覆盖；
    // iOS 的 CriOS/Safari 不适用，这里给 null 表示"未知"，不误判
    const wk = ua.match(/AppleWebKit\/(\d+)/);
    if (wk && !/Android/i.test(ua)) chromium = null;
  }

  const opfs =
    typeof navigator !== 'undefined' &&
    typeof (navigator.storage as StorageManager & { getDirectory?: unknown })?.getDirectory ===
      'function';

  let advice: string | null = null;
  if (native && chromium !== null && chromium < MIN_CHROMIUM) {
    advice =
      `当前系统 WebView 是 Chrome ${chromium}，本应用需要 ${MIN_CHROMIUM} 以上。` +
      '请到应用商店搜索「Android System WebView」并更新，或在 设置 → 应用 → Android System WebView 里点更新；' +
      '更新后完全退出本应用再打开。';
  } else if (native && !opfs) {
    advice =
      '当前系统 WebView 不支持所需的本地存储能力（OPFS），数据可能存不下来。' +
      '请更新「Android System WebView」后重试。';
  }

  return { native, chromium, opfs, advice };
}

/** 一行环境描述，给兼容性提示页和"关于"用 */
export function describeRuntime(info: RuntimeInfo): string {
  const parts = [`WebView ${info.chromium ?? '未知'}`, info.opfs ? 'OPFS 可用' : 'OPFS 不可用'];
  return parts.join(' · ');
}
