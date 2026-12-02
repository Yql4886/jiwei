import { isNative } from './native';
import { phaseLabel, remainingSec, type TimerSession } from './timerMachine';

/**
 * 专注结束的系统提醒（D-02）。
 *
 * 关键点，逐条对应《优化方向建议》4.2：
 * 1. **开始时登记、绑定时长**：`triggerAt = deadlineWallMs`，通知 id 复用 session 的稳定 id；
 *    暂停取消、恢复重排 —— 与状态机同源，不会出现「状态改了、闹钟没改」。
 * 2. **精确闹钟**：`isExactNotification: true`（插件默认）+ `allowWhileIdle: true`，
 *    在 Doze 下走 `setExactAndAllowWhileIdle`。缺权限时降级为非精确并在页面上如实说明。
 * 3. **独立渠道**：`focus-finish-v1`，IMPORTANCE_HIGH + 自带铃音 + 振动。
 *    渠道等级创建后不可改，所以 id 里带版本号，以后调整用新 id。
 * 4. **前台/后台分流**：前台由页面内提示音负责，tick 在到点前取消系统通知，避免响两遍；
 *    后台/锁屏只走系统通知。
 */

const CHANNEL_ID = 'focus-finish-v1';
const CHANNEL_NAME = '专注结束';
/** 自带铃音（res/raw/focus_done.wav）：插件会去掉扩展名按 raw 资源名解析 */
const SOUND = 'focus_done.wav';
const SMALL_ICON = 'ic_stat_jiwei';

export type AlertSupport = 'native' | 'web';
export type PermissionResult = 'granted' | 'denied' | 'unsupported';

/**
 * 关键：**不能**把插件对象本身从 async 函数里 return 出去。
 *
 * Capacitor 的插件对象是个 Proxy，任何属性都会被当成存在的 —— 包括 `then`。
 * 而 async 函数 return 一个「有 then 的对象」时，Promise 会去调它的 `then()` 做 assimilate，
 * Capacitor 的 Proxy 会打印 `"LocalNotifications.then()" is not implemented on android`
 * 然后返回 undefined，于是这个 Promise **永远不 settle**：
 * `await loadPlugin()` 之后的所有代码（排通知、开始计时）全都卡死在那儿。
 *
 * 真机现象：点「开始」没有任何反应，界面停在 01:00。网页版不加载插件，所以测不出来。
 * 改法：插件缓存在模块变量里，异步函数只负责把它准备好，不返回它。
 */
let plugin: typeof import('@capacitor/local-notifications')['LocalNotifications'] | null = null;

async function ensurePlugin(): Promise<boolean> {
  if (plugin) return true;
  try {
    const mod = await import('@capacitor/local-notifications');
    plugin = mod.LocalNotifications;
    return Boolean(plugin);
  } catch {
    return false;
  }
}

export function alertSupport(): AlertSupport {
  return isNative() ? 'native' : 'web';
}

/** 渠道创建是幂等的：重复创建不会重置用户已经改过的设置 */
export async function ensureFocusChannel(): Promise<void> {
  if (!isNative()) return;
  try {
    if (!(await ensurePlugin())) return;
    const LocalNotifications = plugin!;
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: CHANNEL_NAME,
      description: '专注计时到点提醒',
      importance: 5,
      visibility: 1,
      sound: SOUND,
      vibration: true,
      lights: true,
      lightColor: '#2fbf9f',
    });
  } catch {
    /* iOS 没有渠道概念；失败也不影响排通知 */
  }
}

export async function requestAlertPermission(): Promise<PermissionResult> {
  if (!isNative()) return 'unsupported';
  try {
    if (!(await ensurePlugin())) return 'denied';
    const LocalNotifications = plugin!;
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      permission = await LocalNotifications.requestPermissions();
    }
    return permission.display === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export type AlertPermissionStatus = 'granted' | 'denied' | 'prompt';

/**
 * 只读检查通知权限，**不弹系统框**。
 * 计时页与设置页要常驻显示真实状态，不能靠 requestPermissions 每次都弹一次。
 */
export async function checkAlertPermission(): Promise<AlertPermissionStatus> {
  if (!isNative()) return 'prompt';
  try {
    if (!(await ensurePlugin())) return 'prompt';
    const permission = await plugin!.checkPermissions();
    if (permission.display === 'granted') return 'granted';
    if (permission.display === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export interface ExactAlarmStatus {
  /** 是否拥有「精确闹钟」权限；Android 12+ 才需要 */
  granted: boolean;
  /** 拿不到状态（插件不支持/非 Android） */
  unknown: boolean;
}

export async function checkExactAlarmPermission(): Promise<ExactAlarmStatus> {
  if (!isNative()) return { granted: true, unknown: true };
  try {
    if (!(await ensurePlugin())) return { granted: false, unknown: true };
    const LocalNotifications = plugin!;
    const status = await LocalNotifications.checkExactNotificationSetting();
    return { granted: status.exact_alarm === 'granted', unknown: false };
  } catch {
    return { granted: true, unknown: true };
  }
}

/** 跳到系统的「闹钟和提醒」授权页（Android 12+） */
export async function openExactAlarmSettings(): Promise<void> {
  if (!isNative()) return;
  try {
    if (!(await ensurePlugin())) return;
    const LocalNotifications = plugin!;
    await LocalNotifications.changeExactNotificationSetting();
  } catch {
    /* 用户取消或系统页不存在 */
  }
}

function sessionBody(session: TimerSession): { title: string; body: string } {
  if (session.phase === 'focus') {
    return {
      title: '专注结束',
      body: '这一轮专注完成了，休息一下吧',
    };
  }
  return {
    title: `${phaseLabel(session.phase)}结束`,
    body: '休息结束，准备开始下一轮专注',
  };
}

/**
 * 每个通知 id 的到点时刻。用来区分「还没响，可以取消排程」和「已经响了，别动它」。
 *
 * 为什么需要：插件的 `cancel()` 会连**已经弹出来**的那条一起清掉。
 * 真机实测（锁屏到点）：19:41:02 弹出通知，19:41:03 就被完成流程 cancel 掉了 ——
 * 用户只听到声音，拉下通知栏什么也看不到。所以到点之后一律不 cancel。
 */
const deadlineById = new Map<number, number>();

/** 取消单个会话的待发通知（不做任何权限检查，取消不需要权限） */
export async function cancelSessionAlert(notifId: number): Promise<void> {
  if (!isNative()) return;
  const at = deadlineById.get(notifId);
  deadlineById.delete(notifId);
  // 已经过点（或即将过点）的通知是「刚响过的那条」，取消它等于把通知栏里的提醒抹掉。
  // 留 2 秒余量：完成流程与闹钟触发之间有几个毫秒的抖动。
  if (at !== undefined && Date.now() >= at - 2000) return;
  try {
    if (!(await ensurePlugin())) return;
    const LocalNotifications = plugin!;
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
  } catch {
    /* 没排过就没什么可取消的 */
  }
}

/** 清掉已经弹出来的通知（前台已经用应用内提示音提示过了，不该在通知栏再留一条） */
export async function clearDeliveredAlert(notifId: number): Promise<void> {
  if (!isNative()) return;
  try {
    if (!(await ensurePlugin())) return;
    const LocalNotifications = plugin!;
    await LocalNotifications.removeDeliveredNotificationsById({ ids: [notifId] });
  } catch {
    /* 插件旧版本没有这个方法时忽略 */
  }
}

/**
 * 排一次「到点提醒」。
 *
 * `isExactNotification: true` 是默认值，写出来是为了让意图在代码里可见；
 * `isExactMandatory: false` 表示没有精确闹钟权限时**降级为非精确**而不是整次调度失败 ——
 * Doze 下可能延迟几分钟，但不至于完全不响。
 */
export async function scheduleSessionAlert(session: TimerSession): Promise<boolean> {
  if (!isNative()) return false;
  if (session.status !== 'running') return false;
  const atMs = session.deadlineWallMs;
  if (atMs === null) return false;
  // 已经过期的不要排：否则系统会立刻弹一条「专注结束」
  if (remainingSec(session) <= 0) return false;

  try {
    if (!(await ensurePlugin())) return false;
    const LocalNotifications = plugin!;
    await ensureFocusChannel();
    deadlineById.set(session.notifId, atMs);
    const { title, body } = sessionBody(session);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: session.notifId,
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: SMALL_ICON,
          sound: SOUND,
          ongoing: false,
          extra: { route: '/timer', sessionId: session.id },
          /* 精确闹钟：没有权限时降级为非精确，而不是整次调度失败（Doze 下可能晚几分钟，但不至于不响） */
          isExactNotification: true,
          isExactMandatory: false,
          schedule: {
            at: new Date(atMs),
            allowWhileIdle: true,
          },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * 让系统通知与当前会话保持一致：有 running 会话就排、没有就取消。
 * 每次 store 变化都调一次即可 —— 取消 + 重排是幂等的。
 */
export async function syncSessionAlert(
  session: TimerSession | null,
  previousNotifId: number | null
): Promise<void> {
  if (!isNative()) return;
  if (previousNotifId !== null && previousNotifId !== session?.notifId) {
    await cancelSessionAlert(previousNotifId);
  }
  if (!session) return;
  if (session.status !== 'running') {
    await cancelSessionAlert(session.notifId);
    return;
  }
  await cancelSessionAlert(session.notifId);
  await scheduleSessionAlert(session);
}

/** 后台/锁屏时补排（页面不可见时系统可能清掉了通知，恢复前台时也会走到这里） */
export async function armAlertForBackground(session: TimerSession | null): Promise<void> {
  if (!session || session.status !== 'running') return;
  await scheduleSessionAlert(session);
}

/** 供测试与「清空重排」使用：取消本项目排过的全部专注通知 */
export async function cancelAllFocusAlerts(): Promise<void> {
  if (!isNative()) return;
  try {
    if (!(await ensurePlugin())) return;
    const LocalNotifications = plugin!;
    const pending = await LocalNotifications.getPending();
    deadlineById.clear();
    const ours = pending.notifications.filter((item) => item.id >= 1000);
    if (ours.length === 0) return;
    await LocalNotifications.cancel({
      notifications: ours.map((item) => ({ id: item.id })),
    });
  } catch {
    /* 忽略 */
  }
}
