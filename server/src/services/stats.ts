import type { DbRow } from '../db.js';
import { addDays, mondayOf, parseDate, toDateString, todayString } from '../date.js';

export interface HabitRow extends DbRow {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  frequency_type: string;
  weekly_target: number;
  weekdays: string;
  reminder_time: string | null;
  reminder_enabled: boolean;
}

export interface CheckinRow extends DbRow {
  id: string;
  habit_id: string;
  date: string;
  source: string;
}

function parseWeekdays(raw: string): Set<number> {
  try {
    const list = JSON.parse(raw) as number[];
    return new Set(list.filter((n) => n >= 0 && n <= 6));
  } catch {
    return new Set();
  }
}

export function dailyStreak(dates: Set<string>, today: string): number {
  let cursor = dates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function weeklyStreak(weeksMet: Set<string>, today: string): number {
  let cursor = mondayOf(today);
  if (!weeksMet.has(cursor)) {
    cursor = addDays(cursor, -7);
  }
  let streak = 0;
  while (weeksMet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -7);
  }
  return streak;
}

export function weekdayStreak(
  dates: Set<string>,
  scheduled: Set<number>,
  today: string
): number {
  const dow = (dateStr: string) => parseDate(dateStr).getUTCDay();
  let cursor = today;
  while (!scheduled.has(dow(cursor))) {
    cursor = addDays(cursor, -1);
  }
  let streak = 0;
  while (scheduled.has(dow(cursor))) {
    if (!dates.has(cursor)) break;
    streak += 1;
    cursor = addDays(cursor, -1);
    while (!scheduled.has(dow(cursor))) {
      cursor = addDays(cursor, -1);
    }
  }
  return streak;
}

export interface HabitStats {
  todayDone: boolean;
  streak: number;
  weekCount: number;
  weekTarget: number;
  totalCheckins: number;
}

export function computeHabitStats(
  habit: HabitRow,
  checkins: CheckinRow[],
  today: string
): HabitStats {
  const dates = new Set(checkins.map((c) => c.date));
  const monday = mondayOf(today);
  const weekEnd = addDays(monday, 6);
  const weekCount = checkins.filter((c) => c.date >= monday && c.date <= weekEnd).length;
  const weekTarget = habit.frequency_type === 'daily' ? 1 : habit.weekly_target;

  let streak = 0;
  if (habit.frequency_type === 'daily') {
    streak = dailyStreak(dates, today);
  } else if (habit.frequency_type === 'weekly') {
    const byWeek = new Map<string, number>();
    for (const c of checkins) {
      const key = mondayOf(c.date);
      byWeek.set(key, (byWeek.get(key) ?? 0) + 1);
    }
    const weeksMet = new Set<string>();
    for (const [key, count] of byWeek) {
      if (count >= habit.weekly_target) weeksMet.add(key);
    }
    streak = weeklyStreak(weeksMet, today);
  } else {
    streak = weekdayStreak(dates, parseWeekdays(habit.weekdays), today);
  }

  return {
    todayDone: dates.has(today),
    streak,
    weekCount,
    weekTarget,
    totalCheckins: checkins.length,
  };
}

export interface FocusSessionRow extends DbRow {
  id: string;
  habit_id: string | null;
  planned_minutes: number;
  started_at: string;
  ended_at: string;
  completed: boolean;
}

export function focusMinutesForDay(sessions: FocusSessionRow[], date: string): number {
  return sessions
    .filter((s) => s.completed && toDateString(new Date(s.ended_at)) === date)
    .reduce((sum, s) => sum + s.planned_minutes, 0);
}
