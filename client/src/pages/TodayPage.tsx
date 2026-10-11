import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, Flame, Plus, Timer } from 'lucide-react';
import Sprout from '../components/Sprout';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import InlineBanner from '../components/InlineBanner';
import { SkeletonStats } from '../components/Skeleton';
import { useHabits } from '../hooks/useHabits';
import { useTodaySummary } from '../hooks/useTodaySummary';
import { useToast } from '../hooks/useToast';
import { formatDateLabel, greeting, localDateString, weekdayNames } from '../lib/date';
import { formatKm } from '../lib/geo';
import type { Habit } from '../types';

function frequencyLabel(habit: { frequencyType: string; weekdays: number[] }): string {
  if (habit.frequencyType === 'daily') return '每天';
  if (habit.frequencyType === 'weekdays') {
    return habit.weekdays.map((d) => `周${weekdayNames()[d]}`).join(' ');
  }
  return '每周';
}

export default function TodayPage() {
  const { habits, error, refresh, checkIn, uncheck } = useHabits();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const today = localDateString();

  /* 今日汇总（专注 / 跑步 / 英语）：惰性加载，失败不影响打卡 */
  const {
    summary,
    loading: summaryLoading,
    failed: summaryFailed,
    retry: retrySummary,
  } = useTodaySummary();

  /* 逐行打卡的进行中状态：打卡是局部操作，不该锁住整页 */
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<{ id: number; message: string } | null>(null);

  const totalCheckins = useMemo(
    () => habits.reduce((sum, h) => sum + h.stats.totalCheckins, 0),
    [habits]
  );
  const doneCount = habits.filter((h) => h.stats.todayDone).length;
  const stage =
    totalCheckins >= 80 ? 4 : totalCheckins >= 30 ? 3 : totalCheckins >= 10 ? 2 : totalCheckins >= 3 ? 1 : 0;

  const loadFailed = Boolean(error) && habits.length === 0;
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  async function toggle(habit: Habit) {
    if (pendingId !== null) return;
    const wasDone = habit.stats.todayDone;
    setPendingId(habit.id);
    setRowError(null);
    try {
      if (wasDone) {
        await uncheck(habit);
        showToast('已撤销打卡', { variant: 'info' });
      } else {
        await checkIn(habit);
        showToast(`已打卡，连续 ${habit.stats.streak + 1} 天`, { variant: 'success' });
      }
    } catch {
      /* 失败必须留在页面上，不能只弹 toast（方案 §5.1 硬规则 3） */
      const message = offline
        ? wasDone
          ? '撤销失败：没有网络。这次没有撤销，联网后再点一次。'
          : '打卡失败：没有网络。这次没有记上，联网后再点一次。'
        : '打卡失败：服务器没有响应，请稍后重试。';
      setRowError({ id: habit.id, message });
      showToast(message, { variant: 'danger' });
    } finally {
      setPendingId(null);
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
            <strong className="num">{doneCount}</strong>
            <span className="num">/ {habits.length} 已完成</span>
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
            <Timer size={18} aria-hidden="true" />
            开始专注
          </Link>
        </div>
      </section>

      {/* 今天做了什么：专注 / 跑步 / 英语三格，各自可点进对应模块 */}
      <section className="today-progress" aria-label="今天的进度" aria-live="polite">
        {summaryLoading ? (
          <SkeletonStats count={3} />
        ) : summaryFailed ? (
          <InlineBanner
            variant="warn"
            title="今天的汇总没能加载"
            actions={
              <button type="button" className="btn btn-ghost btn-small" onClick={retrySummary}>
                重试
              </button>
            }
          >
            {/* 汇总失败与新记录无关，必须说清楚，避免用户以为记录丢了 */}
            打卡与已记录的内容不受影响，只是这几个数字没读到。
          </InlineBanner>
        ) : (
          <>
            <Link to="/timer" className="progress-cell glass-card">
              <span className="progress-label">今日专注</span>
              <strong className="num">{summary.focusMinutes}</strong>
              <span className="progress-unit">分钟</span>
            </Link>
            <Link to="/run" className="progress-cell glass-card">
              <span className="progress-label">今日跑步</span>
              <strong className="num">{formatKm(summary.runDistanceMeters)}</strong>
              <span className="progress-unit">
                公里 · <span className="num">{summary.runCount}</span> 次
              </span>
            </Link>
            <Link to="/english" className="progress-cell glass-card">
              <span className="progress-label">今日学习</span>
              <strong className="num">{summary.studyQuestions}</strong>
              <span className="progress-unit">
                题 · <span className="num">{summary.studyCount}</span> 套
              </span>
            </Link>
          </>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>今日习惯</h2>
          <Link to="/habits" className="section-link">
            <Plus size={16} aria-hidden="true" />
            管理
          </Link>
        </div>

        {loadFailed ? (
          /* 加载失败绝不能显示成「还没有习惯」——那会让用户以为数据没了 */
          <ErrorState
            kind={offline ? 'offline' : 'server'}
            title="习惯列表没能加载"
            message={offline ? '当前没有网络，无法读取习惯列表。' : '读取习惯列表时出错，可以重试。'}
            hint="你的数据存在本机数据库里，这次失败不会丢。"
            onRetry={() => void refresh()}
          />
        ) : habits.length === 0 ? (
          <EmptyState
            title="还没有习惯"
            description="习惯是这里的最小单位：每天（或每周几次）完成一次，就会长成统计页的那张热力图。"
            primary={{ label: '创建第一个习惯', onClick: () => navigate('/habits') }}
            secondary={{ label: '看看习惯页的模板', onClick: () => navigate('/habits') }}
          />
        ) : (
          <div className="habit-list">
            {habits.map((habit) => {
              const done = habit.stats.todayDone;
              const pending = pendingId === habit.id;
              const weekProgress = `${habit.stats.weekCount}/${habit.stats.weekTarget}`;
              return (
                <div
                  key={habit.id}
                  className={`habit-row glass-card${done ? ' done' : ''}`}
                >
                  <span className="habit-icon" aria-hidden="true">
                    {habit.icon}
                  </span>
                  <span className="habit-main">
                    <span className="habit-name">{habit.name}</span>
                    <span className="habit-meta">
                      {frequencyLabel(habit)} · 本周 <span className="num">{weekProgress}</span>
                      {habit.reminderEnabled && habit.reminderTime && (
                        <span className="habit-reminder">
                          <Bell size={12} aria-hidden="true" />
                          <span className="num">{habit.reminderTime}</span>
                        </span>
                      )}
                    </span>
                    {rowError?.id === habit.id && (
                      <span className="field-error" role="alert">
                        {rowError.message}
                      </span>
                    )}
                  </span>
                  {habit.stats.streak > 0 && (
                    <span className="streak-chip">
                      <Flame size={13} aria-hidden="true" />
                      <span className="num">{habit.stats.streak}</span>
                    </span>
                  )}
                  {/* 打卡按钮独立于整行：原来整行是一个 button，点名字就误打卡 */}
                  <button
                    type="button"
                    className="check-btn"
                    aria-pressed={done}
                    aria-label={done ? `撤销打卡：${habit.name}` : `打卡：${habit.name}`}
                    disabled={pending}
                    aria-busy={pending}
                    onClick={() => void toggle(habit)}
                  >
                    <span className={`check-circle${done ? ' checked' : ''}`}>
                      {pending ? (
                        <span className="spinner" aria-hidden="true" />
                      ) : done ? (
                        <Check size={16} strokeWidth={3} aria-hidden="true" />
                      ) : null}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
