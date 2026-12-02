/**
 * 启动页视频的「版本键」（附录 B §5.3）。
 *
 * 规则：安装 / 更新后第一次启动播一次，之后同一版本不再播。
 * 版本号取原生坑里的 versionName（Capacitor App.getInfo），
 * 网页版拿不到就退回打包常量 —— 两者都变才会重播，宁可少播也不重复打扰。
 */

/** 与 android/app/build.gradle 的 versionName 对齐；改版本时同步改这里 */
export const APP_VERSION = '1.1';

export async function splashVideoVersion(): Promise<string> {
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { App } = await import('@capacitor/app');
      const info = await App.getInfo();
      const version = [info.version, info.build].filter(Boolean).join('+');
      if (version) return version;
    }
  } catch {
    /* 插件缺失 / 调用失败：退回常量 */
  }
  return `${APP_VERSION}+web`;
}
