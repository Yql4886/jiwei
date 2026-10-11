import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { localDateString } from '../lib/date';
import type { AttemptSummary, FocusSummary, RunningStats } from '../types';

export interface TodaySummary {
  focusMinutes: number;
  runDistanceMeters: number;
  runCount: number;
  studyQuestions: number;
  studyCount: number;
}

const EMPTY: TodaySummary = {
  focusMinutes: 0,
  runDistanceMeters: 0,
  runCount: 0,
  studyQuestions: 0,
  studyCount: 0,
};

function isToday(iso: string, today: string): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return localDateString(d) === today;
}

/**
 * 今日汇总：专注时长 / 今日跑量 / 今日学习题量。
 *
 * 用四个**已有**接口组合，不新增服务端接口（避免动到既有的服务端测试）。
 * 全部数据都是"可以稍后到"的次要信息，所以页面先渲染习惯与打卡，
 * 这三格随后填充；失败也不影响打卡（只提示"汇总没加载到"）。
 */
export function useTodaySummary() {
  const [summary, setSummary] = useState<TodaySummary>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const today = localDateString();

    void (async () => {
      try {
        const [focus, running, exams, ielts] = await Promise.all([
          api.get<FocusSummary>('/stats/focus'),
          api.get<RunningStats>('/stats/running'),
          api.get<{ attempts: AttemptSummary[] }>('/exams/attempts?limit=20'),
          api.get<{ attempts: AttemptSummary[] }>('/ielts/attempts?limit=20'),
        ]);
        if (!alive) return;

        const day = running.weekDays?.find((item) => item.date === today);
        const study = [...exams.attempts, ...ielts.attempts].filter((item) =>
          isToday(item.createdAt, today)
        );

        setSummary({
          focusMinutes: Number.isFinite(focus.todayMinutes) ? focus.todayMinutes : 0,
          runDistanceMeters: day?.distanceMeters ?? 0,
          runCount: day?.runs ?? 0,
          studyCount: study.length,
          studyQuestions: study.reduce((sum, item) => sum + (item.totalQuestions ?? 0), 0),
        });
        setFailed(false);
      } catch {
        if (alive) setFailed(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  return { summary, loading, failed, retry };
}
