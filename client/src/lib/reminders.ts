import { Capacitor } from '@capacitor/core';
import type { Habit } from '../types';

export type ReminderSyncResult = 'ok' | 'denied' | 'unsupported' | 'error';

/** 下一次 HH:MM（今天没过就今天，过了就明天）；定时提醒要一个明确的起点 */
function nextOccurrence(hour: number, minute: number): Date {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target;
}

/** 自定义通知渠道：系统设置里显示为「打卡提醒」，而不是插件默认的 Default */
const REMINDER_CHANNEL = 'habit-reminders';

/**
 * 原生壳：把「已启用提醒」的习惯同步成本地系统通知。
 * Web 端返回 unsupported，页面内横幅继续负责提醒。
 */
export async function syncNativeReminders(habits: Habit[]): Promise<ReminderSyncResult> {
  if (!Capacitor.isNativePlatform()) return 'unsupported';

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    const enabled = habits.filter((habit) => habit.reminderEnabled && habit.reminderTime);

    /* 先清空本项目排过的通知，再按当前习惯重建，避免改时间后旧通知还在。
       清空/查询不需要通知权限，放在申请之前 —— 没有任何提醒就不该弹授权框。 */
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((item) => ({ id: item.id })),
      });
    }
    if (enabled.length === 0) return 'ok';

    /* 到这里才申请：只有用户真的开了提醒，系统弹窗才有理由出现 */
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      permission = await LocalNotifications.requestPermissions();
    }
    if (permission.display !== 'granted') return 'denied';

    /* Android 8+ 必须有渠道才能响铃/震动。ID 固定，重复创建不会重置用户改过的设置 */
    try {
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL,
        name: '打卡提醒',
        description: '习惯到点提醒',
        importance: 4,
        vibration: true,
      });
    } catch {
      /* iOS 没有渠道概念；创建失败也不影响后面排通知 */
    }

    await LocalNotifications.schedule({
      notifications: enabled.map((habit) => {
        const [hour, minute] = (habit.reminderTime as string).split(':').map(Number);
        return {
          id: habit.id,
          title: `${habit.icon} ${habit.name}`,
          body: '到打卡时间了',
          channelId: REMINDER_CHANNEL,
          /*
           * 用 `at` + `every: 'day'` 而不是只用 `on`。
           * 真机实测（荣耀 Android 16）：只用 `on` + repeats 时，第二天不会自己再响——
           * 排的是单次精确闹钟，响过之后没有东西重新登记。
           * `every: 'day'` 是插件明确定义的「按天重复」，插件的接收器每次响完会重新排下一次。
           */
          schedule: {
            at: nextOccurrence(hour, minute),
            every: 'day',
            repeats: true,
            allowWhileIdle: true,
          },
        };
      }),
    });

    return 'ok';
  } catch {
    return 'error';
  }
}
