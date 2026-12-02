import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api';
import type { Habit, Checkin } from '../types';
import { localDateString } from '../lib/date';

interface HabitsContextValue {
  habits: Habit[];
  loading: boolean;
  /** 列表加载失败的原因。必须与「真的没有习惯」区分开（方案 §5.1 硬规则 5） */
  error: string | null;
  refresh: () => Promise<void>;
  checkIn: (habit: Habit) => Promise<void>;
  /** 返回 false = 今天本来就没打卡（幂等撤销），调用方别再提示「已撤销」 */
  uncheck: (habit: Habit) => Promise<boolean>;
  upsert: (habit: Partial<Habit> & { name: string }) => Promise<void>;
  remove: (id: number) => Promise<void>;
  addFromTemplate: (templateId: number) => Promise<void>;
}

const HabitsContext = createContext<HabitsContextValue | null>(null);

export function HabitsProvider({ children }: { children: ReactNode }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /* 习惯 id → 今天的 checkin id。refresh 时会水合，
     所以冷启动、切页面、重新拔取之后撤销打卡仍然知道要删哪条。 */
  const [todayCheckinIds, setTodayCheckinIds] = useState<Map<number, number>>(new Map());

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ habits: Habit[] }>('/habits');
      setHabits(data.habits);
      const next = new Map<number, number>();
      for (const habit of data.habits) {
        if (habit.todayCheckinId) next.set(habit.id, habit.todayCheckinId);
      }
      setTodayCheckinIds(next);
      setError(null);
    } catch (e) {
      /* 加载失败以前会被 try/finally 吞掉，页面于是显示成「还没有习惯」。
         现在把原因留在 error 上，由页面渲染「加载失败 + 重试」。 */
      setError(e instanceof Error ? e.message : '习惯列表没能加载');
    } finally {
      setLoading(false);
    }
  }, []);

  // 不再等登录态，挂载即拉取，首屏少一次串行往返
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const checkIn = useCallback(async (habit: Habit) => {
    const data = await api.post<{ checkin: Checkin }>(`/habits/${habit.id}/checkins`, {
      date: localDateString(),
      source: 'manual',
    });
    setTodayCheckinIds((prev) => new Map(prev).set(habit.id, data.checkin.id));
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habit.id
          ? {
              ...h,
              todayCheckinId: data.checkin.id,
              stats: {
                ...h.stats,
                todayDone: true,
                streak: h.stats.streak + 1,
                weekCount: h.stats.weekCount + 1,
                totalCheckins: h.stats.totalCheckins + 1,
              },
            }
          : h
      )
    );
  }, []);

  /**
   * 撤销打卡：走「习惯 + 日期」的幂等接口，不再依赖内存里的 checkin id。
   *
   * 以前 Map 里找不到记录就直接 return（页面却无条件报成功）——冷启动后必然假成功。
   * 现在只有服务端真的删掉一条（changed=true）才改本地状态。
   */
  const uncheck = useCallback(async (habit: Habit): Promise<boolean> => {
    const data = await api.del<{ changed: boolean }>(
      `/habits/${habit.id}/checkins?date=${localDateString()}`
    );
    if (!data.changed) return false;
    setTodayCheckinIds((prev) => {
      const next = new Map(prev);
      next.delete(habit.id);
      return next;
    });
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habit.id
          ? {
              ...h,
              todayCheckinId: null,
              stats: {
                ...h.stats,
                todayDone: false,
                streak: Math.max(0, h.stats.streak - 1),
                weekCount: Math.max(0, h.stats.weekCount - 1),
                totalCheckins: Math.max(0, h.stats.totalCheckins - 1),
              },
            }
          : h
      )
    );
    return true;
  }, []);

  const upsert = useCallback(async (input: Partial<Habit> & { name: string }) => {
    const payload = {
      name: input.name,
      icon: input.icon ?? '🌱',
      frequencyType: input.frequencyType ?? 'daily',
      weeklyTarget: input.weeklyTarget ?? 1,
      weekdays: input.weekdays ?? [],
      reminderTime: input.reminderTime ?? null,
      reminderEnabled: input.reminderEnabled ?? false,
    };
    if (input.id) {
      const data = await api.put<{ habit: Habit }>(`/habits/${input.id}`, payload);
      setHabits((prev) =>
        prev.map((h) =>
          h.id === data.habit.id
            ? { ...data.habit, todayCheckinId: h.todayCheckinId ?? null, stats: h.stats }
            : h
        )
      );
    } else {
      const data = await api.post<{ habit: Habit }>('/habits', payload);
      const habit = {
        ...data.habit,
        todayCheckinId: null,
        stats: {
          todayDone: false,
          streak: 0,
          weekCount: 0,
          weekTarget: data.habit.frequencyType === 'daily' ? 1 : data.habit.weeklyTarget,
          totalCheckins: 0,
        },
      };
      setHabits((prev) => [...prev, habit]);
    }
  }, []);

  const remove = useCallback(async (id: number) => {
    await api.del(`/habits/${id}`);
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const addFromTemplate = useCallback(async (templateId: number) => {
    const data = await api.post<{ habit: Habit }>('/habits/from-template', { templateId });
    const habit = {
      ...data.habit,
      todayCheckinId: null,
      stats: {
        todayDone: false,
        streak: 0,
        weekCount: 0,
        weekTarget: data.habit.frequencyType === 'daily' ? 1 : data.habit.weeklyTarget,
        totalCheckins: 0,
      },
    };
    setHabits((prev) => [...prev, habit]);
  }, []);

  const value = useMemo(
    () => ({ habits, loading, error, refresh, checkIn, uncheck, upsert, remove, addFromTemplate }),
    [habits, loading, error, refresh, checkIn, uncheck, upsert, remove, addFromTemplate]
  );

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits(): HabitsContextValue {
  const ctx = useContext(HabitsContext);
  if (!ctx) throw new Error('useHabits 必须在 HabitsProvider 内使用');
  return ctx;
}
