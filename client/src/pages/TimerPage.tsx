import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import ProgressRing from '../components/ProgressRing';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { api } from '../api';
import { beep, vibrate } from '../lib/sound';
import {
  DEFAULT_CONFIG,
  formatSeconds,
  initialTimerState,
  nextPhase,
  phaseLabel,
  phaseTotalSeconds,
  remainingFromEndsAt,
  type Phase,
  type TimerConfig,
  type TimerState,
} from '../lib/timer';
import { localDateString } from '../lib/date';
import { extractDurationMinutes, hasDurationLabel, replaceDurationMinutes } from '../lib/habitDuration';

const STORAGE_KEY = 'jiwei_timer_v1';

interface PersistedTimer {
  config: TimerConfig;
  state: TimerState;
}

function loadTimer(): PersistedTimer {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedTimer;
      parsed.state.remainingSeconds = remainingFromEndsAt(
        parsed.state.endsAt,
        parsed.state.totalSeconds
      );
      return parsed;
    }
  } catch {
    // 忽略损坏的本地状态
  }
  return { config: DEFAULT_CONFIG, state: initialTimerState(DEFAULT_CONFIG) };
}

const PRESETS = [
  { label: '标准', config: { ...DEFAULT_CONFIG } },
  { label: '加长', config: { focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20, roundsBeforeLongBreak: 4 } },
];

export default function TimerPage() {
  const { habits, upsert } = useHabits();
  const { showToast } = useToast();
  const [timer, setTimer] = useState<PersistedTimer>(loadTimer);
  const [customMinutes, setCustomMinutes] = useState('30');
  const [displaySeconds, setDisplaySeconds] = useState(timer.state.remainingSeconds);
  const completingRef = useRef(false);

  /* 刷新恢复计时的那一帧禁用圆环过渡，否则会看到环从 0% 转过去（数字跳变） */
  const [justRestored, setJustRestored] = useState(() => timer.state.endsAt !== null);
  useEffect(() => {
    if (!justRestored) return;
    const id = window.requestAnimationFrame(() => setJustRestored(false));
    return () => window.cancelAnimationFrame(id);
  }, [justRestored]);

  const { config, state } = timer;
  const running = state.endsAt !== null;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
  }, [timer]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDisplaySeconds(remainingFromEndsAt(state.endsAt, state.totalSeconds));
    }, 500);
    return () => window.clearInterval(interval);
  }, [state.endsAt, state.totalSeconds]);

  useEffect(() => {
    if (state.endsAt === null) return;
    const remaining = remainingFromEndsAt(state.endsAt, state.totalSeconds);
    if (remaining > 0 || completingRef.current) return;
    completingRef.current = true;

    const now = new Date();
    const finishedPhase = state.phase;
    let next = nextPhase(config, finishedPhase, state.round);

    if (finishedPhase === 'focus') {
      beep();
      vibrate();
      const habit = habits.find((h) => h.id === state.habitId);
      showToast(habit ? `专注完成，已计入「${habit.name}」` : '本轮专注完成');
      void (async () => {
        try {
          await api.post('/focus-sessions', {
            plannedMinutes: config.focusMinutes,
            startedAt: state.startedAt ?? new Date(now.getTime() - config.focusMinutes * 60000).toISOString(),
            endedAt: now.toISOString(),
            habitId: state.habitId,
            completed: true,
            checkinDate: localDateString(now),
          });
        } catch {
          showToast('专注记录保存失败，请检查网络');
        }
      })();
    } else {
      beep();
      vibrate();
      showToast('休息结束，开始下一轮专注');
    }

    setTimer((prev) => {
      const nextTotal = phaseTotalSeconds(prev.config, next.phase);
      return {
        config: prev.config,
        state: {
          ...prev.state,
          phase: next.phase,
          round: next.round,
          remainingSeconds: nextTotal,
          totalSeconds: nextTotal,
          endsAt: null,
          startedAt: null,
        },
      };
    });
    completingRef.current = false;
  }, [state.endsAt, state.totalSeconds, state.phase, state.round, state.habitId, state.startedAt, config, habits, showToast]);

  function start() {
    const remaining = remainingFromEndsAt(state.endsAt, state.totalSeconds);
    if (remaining <= 0) return;
    setTimer((prev) => ({
      config: prev.config,
      state: {
        ...prev.state,
        endsAt: Date.now() + remaining * 1000,
        startedAt: prev.state.startedAt ?? (prev.state.phase === 'focus' ? new Date().toISOString() : null),
      },
    }));
  }

  function pause() {
    const remaining = remainingFromEndsAt(state.endsAt, state.totalSeconds);
    setTimer((prev) => ({ ...prev, state: { ...prev.state, endsAt: null, remainingSeconds: remaining } }));
  }

  function reset() {
    setTimer((prev) => {
      const total = phaseTotalSeconds(prev.config, prev.state.phase);
      return { ...prev, state: { ...prev.state, remainingSeconds: total, totalSeconds: total, endsAt: null, startedAt: null } };
    });
  }

  function selectPhase(phase: Phase) {
    setTimer((prev) => {
      const total = phaseTotalSeconds(prev.config, phase);
      return { ...prev, state: { ...prev.state, phase, remainingSeconds: total, totalSeconds: total, endsAt: null, startedAt: null } };
    });
  }

  function applyPreset(config: TimerConfig) {
    const state = initialTimerState(config);
    setTimer({ config, state });
  }

  async function applyCustom() {
    const minutes = Math.min(240, Math.max(1, Number(customMinutes) || 30));
    const habit = state.habitId ? habits.find((h) => h.id === state.habitId) : undefined;
    if (habit && hasDurationLabel(habit.name)) {
      const nextName = replaceDurationMinutes(habit.name, minutes);
      if (nextName !== habit.name) {
        try {
          await upsert({
            id: habit.id,
            name: nextName,
            icon: habit.icon,
            frequencyType: habit.frequencyType,
            weeklyTarget: habit.weeklyTarget,
            weekdays: habit.weekdays,
            reminderTime: habit.reminderTime,
            reminderEnabled: habit.reminderEnabled,
          });
        } catch {
          showToast('习惯时长同步失败');
        }
      }
    }
    setTimer((prev) => {
      const config = { ...DEFAULT_CONFIG, focusMinutes: minutes };
      const state =
        prev.state.phase === 'focus' && prev.state.endsAt === null
          ? {
              ...prev.state,
              remainingSeconds: minutes * 60,
              totalSeconds: minutes * 60,
              startedAt: null,
            }
          : prev.state;
      return { config, state };
    });
  }

  const progress = state.totalSeconds > 0 ? 1 - displaySeconds / state.totalSeconds : 0;

  return (
    <div className="page timer-page">
      <section className="timer-presets">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            className={`chip${config.focusMinutes === preset.config.focusMinutes ? ' active' : ''}`}
            onClick={() => applyPreset(preset.config)}
          >
            {preset.label} {preset.config.focusMinutes}/{preset.config.shortBreakMinutes}
          </button>
        ))}
        <div className="custom-preset">
          <input
            className="input custom-minutes"
            type="number"
            min={1}
            max={240}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            aria-label="自定义专注分钟数"
          />
          <button className="btn btn-ghost" onClick={applyCustom}>分钟</button>
        </div>
      </section>

      <section className="timer-main glass-card">
        <div className="phase-tabs">
          {(['focus', 'shortBreak', 'longBreak'] as Phase[]).map((phase) => (
            <button
              key={phase}
              className={state.phase === phase ? 'active' : ''}
              onClick={() => selectPhase(phase)}
            >
              {phaseLabel(phase)}
            </button>
          ))}
        </div>
        <ProgressRing
          size={230}
          box="min(13.5rem, 76vw)"
          stroke={10}
          progress={progress}
          role="timer"
          resuming={justRestored}
          label={`${phaseLabel(state.phase)}剩余 ${formatSeconds(displaySeconds)}`}
        >
          <div className="timer-time num">{formatSeconds(displaySeconds)}</div>
          <div className="timer-phase-label">{phaseLabel(state.phase)}</div>
          <div className="round-dots">
            {Array.from({ length: config.roundsBeforeLongBreak }).map((_, i) => (
              <span key={i} className={i < (state.round % config.roundsBeforeLongBreak) ? 'filled' : ''} />
            ))}
          </div>
        </ProgressRing>
        <div className="timer-controls">
          {!running ? (
            <button className="btn btn-primary btn-large" onClick={start} disabled={displaySeconds <= 0}>
              <Play size={20} fill="currentColor" />
              开始
            </button>
          ) : (
            <button className="btn btn-secondary btn-large" onClick={pause}>
              <Pause size={20} fill="currentColor" />
              暂停
            </button>
          )}
          <button className="btn btn-ghost btn-icon" onClick={reset} aria-label="重置">
            <RotateCcw size={20} />
          </button>
        </div>
      </section>

      <section className="timer-bind glass-card">
        <label className="field">
          <span>本轮关联习惯（完成后自动打卡）</span>
          <select
            className="input select"
            value={state.habitId ?? ''}
            onChange={(e) => {
              const nextId = e.target.value ? Number(e.target.value) : null;
              const habit = nextId ? habits.find((h) => h.id === nextId) : undefined;
              const minutes = habit ? extractDurationMinutes(habit.name) : null;
              setTimer((prev) => {
                const config = minutes ? { ...prev.config, focusMinutes: minutes } : prev.config;
                const total = phaseTotalSeconds(config, prev.state.phase);
                const state =
                  prev.state.phase === 'focus' && prev.state.endsAt === null
                    ? {
                        ...prev.state,
                        habitId: nextId,
                        remainingSeconds: total,
                        totalSeconds: total,
                      }
                    : { ...prev.state, habitId: nextId };
                return { config, state };
              });
              if (minutes) setCustomMinutes(String(minutes));
            }}
          >
            <option value="">不关联</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.icon} {h.name}
              </option>
            ))}
          </select>
        </label>
      </section>
    </div>
  );
}
