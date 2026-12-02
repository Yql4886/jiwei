import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';

/**
 * 系统设置跳转（原生插件 `JiweiSettings`）。
 *
 * 网页版没有「应用通知设置」这种页面，直接返回 false，由调用方给文案而不是假装跳了。
 * App 内两个入口：
 * - 通知：本 App 的通知设置页（ColorOS 上就是「通知管理 → 积微」）；
 * - 应用详情：权限（定位 / 麦克风）都在这里改。
 */
interface JiweiSettingsPlugin {
  openNotificationSettings(): Promise<{ opened: boolean }>;
  openAppDetailsSettings(): Promise<{ opened: boolean }>;
  openLocationSettings(): Promise<{ opened: boolean }>;
}

const JiweiSettings = registerPlugin<JiweiSettingsPlugin>('JiweiSettings');

export async function openNotificationSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const result = await JiweiSettings.openNotificationSettings();
    return Boolean(result?.opened);
  } catch {
    return false;
  }
}

export async function openAppDetailsSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const result = await JiweiSettings.openAppDetailsSettings();
    return Boolean(result?.opened);
  } catch {
    return false;
  }
}

export async function openLocationSettings(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const result = await JiweiSettings.openLocationSettings();
    return Boolean(result?.opened);
  } catch {
    return false;
  }
}
