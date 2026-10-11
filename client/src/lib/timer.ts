export type Phase = 'focus' | 'shortBreak' | 'longBreak';

export interface TimerConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  roundsBeforeLongBreak: number;
}

export const DEFAULT_CONFIG: TimerConfig = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  roundsBeforeLongBreak: 4,
};

export interface TimerState {
  phase: Phase;
  round: number;
  remainingSeconds: number;
  endsAt: number | null;
  totalSeconds: number;
  habitId: number | null;
  startedAt: string | null;
}

export function phaseTotalSeconds(config: TimerConfig, phase: Phase): number {
  switch (phase) {
    case 'focus':
      return config.focusMinutes * 60;
    case 'shortBreak':
      return config.shortBreakMinutes * 60;
    case 'longBreak':
      return config.longBreakMinutes * 60;
  }
}

export function initialTimerState(config: TimerConfig): TimerState {
  return {
    phase: 'focus',
    round: 0,
    remainingSeconds: phaseTotalSeconds(config, 'focus'),
    endsAt: null,
    totalSeconds: phaseTotalSeconds(config, 'focus'),
    habitId: null,
    startedAt: null,
  };
}

export function nextPhase(
  config: TimerConfig,
  phase: Phase,
  round: number
): { phase: Phase; round: number } {
  if (phase === 'focus') {
    const nextRound = round + 1;
    const next =
      nextRound % config.roundsBeforeLongBreak === 0 ? 'longBreak' : 'shortBreak';
    return { phase: next, round: nextRound };
  }
  return { phase: 'focus', round };
}

export function remainingFromEndsAt(endsAt: number | null, totalSeconds: number, now = Date.now()): number {
  if (endsAt === null) return totalSeconds;
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function phaseLabel(phase: Phase): string {
  switch (phase) {
    case 'focus':
      return '专注';
    case 'shortBreak':
      return '短休息';
    case 'longBreak':
      return '长休息';
  }
}

