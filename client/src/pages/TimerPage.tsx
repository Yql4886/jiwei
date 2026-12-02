import { useEffect, useRef, useState } from 'react';
import { AlarmClock, BellOff, Pause, Play, RotateCcw } from 'lucide-react';
import ProgressRing from '../components/ProgressRing';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { prepareFocusAlerts, useTimerMachine } from '../hooks/useTimerMachine';
import { formatSeconds, phaseLabel, type Phase } from '../lib/timerMachine';
import {
  applyPreset,
  bindHabit,
  cancelSession,
  pauseSession,
  resumeSession,
  selectIdlePhase,
  setDurations,
  startSession,
} from '../lib/timerMachine';
import { checkAlertPermission, checkExactAlarmPermission, openExactAlarmSettings } from '../lib/timerAlerts';
import { openNotificationSettings } from '../lib/appSettings';
import { primeAudio } from '../lib/sound';
import { isNative } from '../lib/native';
import { extractDurationMinutes, hasDurationLabel, replaceDurationMinutes } from '../lib/habitDuration';

const PRESETS: { label: string; focus: number; shortBreak: number; longBreak: number }[] = [
  { label: '标准', focus: 25, shortBreak: 5, longBreak: 15 },
  { label: '加长', focus: 50, shortBreak: 10, longBreak: 20 },
];

const PHASES: Phase[] = ['focus', 'shortBreak', 'longBreak'];

/**
 * 时长输入：点进去能直接用数字键盘改（TC-31 的同类问题），
 * 失焦 / 回车时校验并提交，范围 1–240 分钟。
 */
function DurationInput({
  label,
  seconds,
  disabled,
  onCommit,
}: {
  label: string;
  seconds: number;
  disabled: boolean;
  onCommit: (seconds: number) => void;
}) {
  const [draft, setDraft] = useState(String(Math.round(seconds / 60)));

  useEffect(() => {
    setDraft(String(Math.round(seconds / 60)));
  }, [seconds]);

  const commit = () => {
    const minutes = Math.min(240, Math.max(1, Math.round(Number(draft) || 0)));
    setDraft(String(minutes));
    if (minutes * 60 !== seconds) onCommit(minutes * 60);
  };

  return (
    <label className="duration-field">
      <span className="duration-label">{label}</span>
      <span className="duration-input-wrap">
        <input
          className="input duration-input num"
          type="number"
          inputMode="numeric"
          min={1}
          max={240}
          value={draft}
          disabled={disabled}
          aria-label={`${label}时长（分钟）`}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
        <span className="muted">分钟</span>
      </span>
    </label>
  );
}

export default function TimerPage() {
  const { habits, upsert } = useHabits();
  const { showToast } = useToast();
  const { state, phase, plannedSec, remainingSec, progress, running, paused, session } =
    useTimerMachine();
  const [customMinutes, setCustomMinutes] = useState(() =>
    String(Math.round(state.durations.focus / 60))
  );
  const [exactAlarmMissing, setExactAlarmMissing] = useState(false);
  /* 通知权限常驻状态：ColorOS 默认关闭通知，只在点开始时弹一次 toast 不够（P0-01） */
  const [notifDenied, setNotifDenied] = useState(false);
  const deniedNotifiedRef = useRef(false);
  const busyRef = useRef(false);

  /* 预设/阶段改动后同步「自定义」输入框：否则圆环上是 25:00、输入框里却是 30，看着像 bug */
  useEffect(() => {
    setCustomMinutes(String(Math.round(state.durations.focus / 60)));
  }, [state.durations.focus]);

  /* 圆环恢复时不做过渡，否则会看到环从 0% 转过去（数字跳变） */
  const [justRestored, setJustRestored] = useState(true);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setJustRestored(false));
    return () => window.cancelAnimationFrame(id);
  }, []);

  /* 精确闹钟权限：Android 12+ 没有它，Doze 下提醒可能晚几十分钟。首屏就如实提示 */
  useEffect(() => {
    if (!isNative()) return;
    let alive = true;
    void checkExactAlarmPermission().then((status) => {
      if (alive) setExactAlarmMissing(!status.granted && !status.unknown);
    });
    return () => {
      alive = false;
    };
  }, []);

  /* 通知权限：挂载时读一次真实状态，从系统设置返回时（visibilitychange）再读一次 */
  useEffect(() => {
    if (!isNative()) return;
    let alive = true;
    const sync = () => {
      void checkAlertPermission().then((status) => {
        if (alive) setNotifDenied(status === 'denied');
      });
    };
    sync();
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const activePhase = session?.phase ?? phase;
  const roundsBeforeLongBreak = state.roundsBeforeLongBreak;
  const roundDots = Array.from({ length: roundsBeforeLongBreak }).map(
    (_, index) => index < state.round % roundsBeforeLongBreak
  );

  async function openNotificationSettingsOrHint() {
    const opened = await openNotificationSettings();
    if (!opened) {
      showToast('请在系统的「应用通知」里允许积微发送通知', { variant: 'info' });
    }
  }

  async function handleStart() {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      // 用户手势里预热音频：到点才能在前台出声，否则只能指望系统通知
      primeAudio();
      if (isNative()) {
        const readiness = await prepareFocusAlerts();
        // 只有拿到确定状态时才改横幅；超时兜底（unknown）时保留挂载时查到的结论
        if (!readiness.exactAlarm.unknown) {
          setExactAlarmMissing(!readiness.exactAlarm.granted);
        }
        if (readiness.permission === 'denied') {
          setNotifDenied(true);
          if (!deniedNotifiedRef.current) {
            deniedNotifiedRef.current = true;
            /* 「去开启」必须落到**通知**设置页。以前调的是精确闹钟页，Android 11 上根本不存在。 */
            showToast('系统通知已关闭：锁屏到点不会响，回到 App 才能看到结果', {
              variant: 'warning',
              action: {
                label: '去开启',
                onClick: () => void openNotificationSettingsOrHint(),
              },
            });
          }
        }
      }
      startSession();
    } finally {
      busyRef.current = false;
    }
  }

  function handlePrimary() {
    if (running) {
      pauseSession();
      showToast('已暂停，倒计时和提醒都停住了', { variant: 'info' });
      return;
    }
    if (paused) {
      primeAudio();
      resumeSession();
      return;
    }
    void handleStart();
  }

  function handleReset() {
    if (!session) {
      showToast('本轮还没开始', { variant: 'info' });
      return;
    }
    cancelSession();
    showToast('已放弃本轮，不会记录专注时长', { variant: 'info' });
  }

  async function applyCustom() {
    const minutes = Math.min(240, Math.max(1, Math.round(Number(customMinutes) || 30)));
    setCustomMinutes(String(minutes));
    const habit = state.idle.habitId
      ? habits.find((item) => item.id === state.idle.habitId)
      : undefined;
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
          showToast('习惯时长同步失败', { variant: 'warning' });
        }
      }
    }
    // 自定义只改「专注」这一段；休息时长在下面的分组里各自维护（D-12）
    setDurations({ focus: minutes * 60 });
  }

  function chooseHabit(nextId: number | null) {
    bindHabit(nextId);
    const habit = nextId ? habits.find((item) => item.id === nextId) : undefined;
    const minutes = habit ? extractDurationMinutes(habit.name) : null;
    if (minutes) {
      setDurations({ focus: minutes * 60 });
      setCustomMinutes(String(minutes));
    }
  }

  const primaryLabel = running ? '暂停' : paused ? '继续' : '开始';

  return (
    <div className="page timer-page">
      <section className="timer-presets">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            className={`chip${
              state.durations.focus === preset.focus * 60 &&
              state.durations.shortBreak === preset.shortBreak * 60 &&
              state.durations.longBreak === preset.longBreak * 60
                ? ' active'
                : ''
            }`}
            onClick={() =>
              applyPreset({
                focus: preset.focus * 60,
                shortBreak: preset.shortBreak * 60,
                longBreak: preset.longBreak * 60,
              })
            }
          >
            {preset.label} {preset.focus}/{preset.shortBreak}
          </button>
        ))}
        <div className="custom-preset">
          <span className="muted custom-label">专注</span>
          <input
            className="input custom-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={240}
            value={customMinutes}
            aria-label="自定义专注分钟数"
            onChange={(event) => setCustomMinutes(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void applyCustom();
            }}
            onBlur={() =>
              setCustomMinutes((prev) =>
                String(Math.min(240, Math.max(1, Math.round(Number(prev) || 30))))
              )
            }
          />
          <span className="muted">分钟</span>
          <button className="btn btn-ghost btn-small" onClick={() => void applyCustom()}>
            应用
          </button>
        </div>
      </section>

      {exactAlarmMissing && (
        <div className="inline-notice" role="status">
          <AlarmClock size={16} aria-hidden="true" />
          <span>系统未授予精确闹钟权限，锁屏时提醒可能晚几分钟。</span>
          <button className="btn btn-ghost btn-small" onClick={() => void openExactAlarmSettings()}>
            去开启
          </button>
        </div>
      )}

      {notifDenied && (
        <div className="inline-notice" role="status">
          <BellOff size={16} aria-hidden="true" />
          <span>
            系统通知已关闭：锁屏到点只会静默结束。ColorOS 还需要在「设置 → 通知与状态栏 → 积微」里允许。
          </span>
          <button
            className="btn btn-ghost btn-small"
            onClick={() => void openNotificationSettingsOrHint()}
          >
            去开启
          </button>
        </div>
      )}

      <section className="timer-main">
        <div className="phase-tabs" role="group" aria-label="阶段">
          {PHASES.map((item) => (
            <button
              key={item}
              className={activePhase === item ? 'active' : ''}
              aria-pressed={activePhase === item}
              disabled={Boolean(session)}
              title={session ? '本轮正在进行，结束后才能切换阶段' : undefined}
              onClick={() => selectIdlePhase(item)}
            >
              {phaseLabel(item)}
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
          label={`${phaseLabel(activePhase)}剩余 ${formatSeconds(remainingSec)}`}
        >
          <div className="timer-time num">{formatSeconds(remainingSec)}</div>
          <div className="timer-phase-label">
            {phaseLabel(activePhase)}
            {paused ? ' · 已暂停' : ''}
          </div>
          <div className="round-dots" aria-hidden="true">
            {roundDots.map((filled, index) => (
              <span key={index} className={filled ? 'filled' : ''} />
            ))}
          </div>
        </ProgressRing>
        <div className="timer-controls">
          <button
            className={`btn ${running ? 'btn-secondary' : 'btn-primary'} btn-large`}
            onClick={handlePrimary}
            disabled={!running && !paused && plannedSec <= 0}
          >
            {running ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            {primaryLabel}
          </button>
        </div>
        <button type="button" className="timer-reset" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" />
          放弃本轮
        </button>
        <p className="timer-hint">
          到点会以系统通知提醒；即使页面被关掉或锁屏，完成状态也会按开始时刻自动补算，不会漏记。
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>本轮时长</h2>
        </div>
        <div className="group">
          <div className="group-row">
            <div className="duration-grid">
              {PHASES.map((item) => (
                <DurationInput
                  key={item}
                  label={phaseLabel(item)}
                  seconds={state.durations[item]}
                  disabled={Boolean(session)}
                  onCommit={(seconds) => {
                    if (item === 'focus') setDurations({ focus: seconds });
                    else if (item === 'shortBreak') setDurations({ shortBreak: seconds });
                    else setDurations({ longBreak: seconds });
                  }}
                />
              ))}
            </div>
          </div>
          <div className="group-row">
            <p className="field-hint">
              三个阶段各自独立保存：把「短休息」改成 15 分钟，只会影响休息，不动专注时长。
              {session ? ' 本轮正在进行，结束后才能改。' : ''}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="group">
          <label className="timer-bind-row">
            <span className="entry-main">
              <strong>本轮关联习惯</strong>
              <span>完成后自动打卡</span>
            </span>
            <select
              className="input select"
              value={state.idle.habitId ?? ''}
              onChange={(event) =>
                chooseHabit(event.target.value ? Number(event.target.value) : null)
              }
            >
              <option value="">不关联</option>
              {habits.map((habit) => (
                <option key={habit.id} value={habit.id}>
                  {habit.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
    </div>
  );
}
