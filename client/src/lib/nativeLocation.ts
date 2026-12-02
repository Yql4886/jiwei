import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isNative } from './native';

/**
 * 原生后台定位（只用于 App 形态）。
 *
 * Android 侧是一个 location 类型的前台服务（`RunLocationService`），因此：
 * - 锁屏 / 切后台时**继续收点**（WebView 的 geolocation 会在这时被系统冻结）；
 * - 通知栏常驻一条「正在记录跑步」，符合系统对前台服务的要求；
 * - 不需要用户去设置里选「始终允许」后台定位（那是无前台服务时才需要的权限）。
 *
 * Web 端不走这里（`startNativeWatch` 会抛错），调用方回退到 navigator.geolocation。
 */
export interface NativeLocationPoint {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  /** 毫秒时间戳 */
  timestamp: number;
}

interface RunLocationPlugin {
  start(): Promise<{ tracking: boolean }>;
  stop(): Promise<void>;
  isTracking(): Promise<{ tracking: boolean }>;
  isLocationEnabled(): Promise<{ enabled: boolean }>;
  openLocationSettings(): Promise<void>;
  isIgnoringBatteryOptimizations(): Promise<{ ignoring: boolean }>;
  requestIgnoreBatteryOptimizations(): Promise<void>;
  drain(): Promise<{ points: string }>;
  updateNotice(options: { text: string }): Promise<void>;
  addListener(
    eventName: 'location',
    listener: (point: NativeLocationPoint) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'error',
    listener: (event: { message: string }) => void
  ): Promise<PluginListenerHandle>;
}

const RunLocation = registerPlugin<RunLocationPlugin>('RunLocation');

export interface NativeWatchHandle {
  stop(): Promise<void>;
}

export function nativeLocationAvailable(): boolean {
  return isNative();
}

/**
 * 启动原生定位监听。
 *
 * 顺序很重要：**先注册监听再 start**，否则服务一开始发出的点会丢。
 * 失败时抛错，调用方负责回退到浏览器定位。
 */
export async function startNativeWatch(handlers: {
  onPoint(point: NativeLocationPoint): void;
  onError(message: string): void;
}): Promise<NativeWatchHandle> {
  if (!isNative()) throw new Error('非原生环境，请使用浏览器定位');

  const handles: PluginListenerHandle[] = [];
  handles.push(await RunLocation.addListener('location', (point) => handlers.onPoint(point)));
  handles.push(
    await RunLocation.addListener('error', (event) => handlers.onError(event.message))
  );

  try {
    await RunLocation.start();
  } catch (error) {
    for (const handle of handles) {
      try {
        await handle.remove();
      } catch {
        /* 忽略 */
      }
    }
    throw error instanceof Error ? error : new Error('原生定位启动失败');
  }

  return {
    async stop() {
      try {
        await RunLocation.stop();
      } catch {
        /* 服务已经停了 */
      }
      for (const handle of handles) {
        try {
          await handle.remove();
        } catch {
          /* 忽略 */
        }
      }
    },
  };
}

/** 系统定位开关（关着时轨迹不可能准，需要先引导用户打开） */
export async function isLocationEnabled(): Promise<boolean> {  if (!isNative()) return true;
  try {
    return (await RunLocation.isLocationEnabled()).enabled;
  } catch {
    return true;
  }
}

/** 跳到系统「定位服务」设置页 */
export async function openLocationSettings(): Promise<void> {
  if (!isNative()) return;
  try {
    await RunLocation.openLocationSettings();
  } catch {
    /* 忽略 */
  }
}

/**
 * 把本应用加入电池优化白名单（弹出系统一次性授权框）。
 * 国产 ROM 的后台清理很激进，不做这一步锁屏后仍可能被杀。
 */
export async function ensureBatteryWhitelist(): Promise<void> {
  if (!isNative()) return;
  try {
    const { ignoring } = await RunLocation.isIgnoringBatteryOptimizations();
    if (!ignoring) await RunLocation.requestIgnoreBatteryOptimizations();
  } catch {
    /* 用户拒绝或系统不支持时静默 */
  }
}

/**
 * 刷新跑步常驻通知的正文（「2.34 公里 · 18:42」）。
 *
 * 固定文案的常驻通知对用户是噪音；能实时看到距离与时长，这条通知才有意义，
 * 也符合 Android 对前台服务「用户必须能看见它在干什么」的要求。
 */
export async function updateRunNotice(text: string): Promise<void> {
  if (!isNative() || !text) return;
  try {
    await RunLocation.updateNotice({ text });
  } catch {
    /* 服务没在跑 / 插件旧版本：忽略 */
  }
}

export interface BufferedPoint {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  timestamp: number;
}

/**
 * 取回原生侧缓存的轨迹点（WebView 被冻结期间漏掉的）。
 * 与已处理的点重复时会被距离过滤（<1.5m）自然丢弃，所以可以放心重复调用。
 */
export async function drainBufferedPoints(): Promise<BufferedPoint[]> {
  if (!isNative()) return [];
  try {
    const { points } = await RunLocation.drain();
    const parsed = JSON.parse(points || '[]') as BufferedPoint[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
