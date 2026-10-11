import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Flame, Plus, Timer } from 'lucide-react';
import Sprout from '../components/Sprout';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { formatDateLabel, greeting, localDateString, weekdayNames } from '../lib/date';

function frequencyLabel(habit: { frequencyType: string; weekdays: number[] }): string {
  if (habit.frequencyType === 'daily') return '每天';
  if (habit.frequencyType === 'weekdays') {
    return habit.weekdays.map((d) => `周${weekdayNames()[d]}`).join(' ');
  }
  return '每周';
}

export default function TodayPage() {
  const { habits, checkIn, uncheck } = useHabits();
  const { showToast } = useToast();
  const today = localDateString();

  const totalCheckins = useMemo(
    () => habits.reduce((sum, h) => sum + h.stats.totalCheckins, 0),
    [habits]
  );
  const doneCount = habits.filter((h) => h.stats.todayDone).length;
  const stage = totalCheckins >= 80 ? 4 : totalCheckins >= 30 ? 3 : totalCheckins >= 10 ? 2 : totalCheckins >= 3 ? 1 : 0;

  async function toggle(habit: (typeof habits)[number]) {
    try {
      if (habit.stats.todayDone) {
        await uncheck(habit);
        showToast('已撤销打卡');
      } else {
        await checkIn(habit);
        showToast(`已打卡：${habit.name}`);
      }
    } catch {
      showToast('操作失败，请稍后再试');
    }
  }

  return (
    <div className="page">
      <section className="today-hero glass-card">
        <div className="today-heading">
          <div>
            <p className="eyebrow">{formatDateLabel(today)}</p>
            <h1>{greeting()}</h1>
          </div>
          <div className="today-count">
            <strong>{doneCount}</strong>
            <span>/ {habits.length} 已完成</span>
          </div>
        </div>
        <div className="growth-row">
          <Sprout stage={stage} />
          <div>
            <p className="growth-text">你的小苗</p>
            <p className="growth-sub">
              {stage === 0 && '完成一次打卡，让种子发芽'}
              {stage === 1 && '已经发芽了，继续浇水'}
              {stage === 2 && '长出了新叶子，继续坚持'}
              {stage === 3 && '小苗越来越茂盛'}
              {stage === 4 && '开花了，积微成著'}
            </p>
          </div>
          <Link to="/timer" className="focus-quick">
            <Timer size={18} />
            开始专注
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>今日习惯</h2>
          <Link to="/habits" className="section-link">
            <Plus size={16} />
            管理
          </Link>
        </div>
        {habits.length === 0 ? (
          <div className="empty-state glass-card">
            <Sprout stage={0} size={64} />
            <p>还没有习惯，先添加一个吧</p>
            <Link to="/habits" className="btn btn-primary">添加习惯</Link>
          </div>
        ) : (
          <div className="habit-list">
            {habits.map((habit) => {
              const done = habit.stats.todayDone;
              const weekProgress = `${habit.stats.weekCount}/${habit.stats.weekTarget}`;
              return (
                <button
                  key={habit.id}
                  className={`habit-row glass-card${done ? ' done' : ''}`}
                  onClick={() => void toggle(habit)}
                >
                  <span className="habit-icon">{habit.icon}</span>
                  <span className="habit-main">
                    <span className="habit-name">{habit.name}</span>
                    <span className="habit-meta">
                      {frequencyLabel(habit)} · 本周 {weekProgress}
                      {habit.reminderEnabled && habit.reminderTime && (
                        <span className="habit-reminder">
                          <Bell size={12} />
                          {habit.reminderTime}
                        </span>
                      )}
                    </span>
                  </span>
                  {habit.stats.streak > 0 && (
                    <span className="streak-chip">
                      <Flame size={13} />
                      {habit.stats.streak}
                    </span>
                  )}
                  <span className={`check-circle${done ? ' checked' : ''}`}>
                    {done && <Check size={18} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

