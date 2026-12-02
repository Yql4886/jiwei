import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronRight, Flame, Plus, Timer } from 'lucide-react';
import Sprout from '../components/Sprout';
import HabitIcon from '../components/HabitIcon';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import InlineBanner from '../components/InlineBanner';
import ProgressRing from '../components/ProgressRing';
import { SkeletonIndicator } from '../components/Skeleton';
import { useHabits } from '../hooks/useHabits';
import { useTodaySummary } from '../hooks/useTodaySummary';
import { usePageSubtitle } from '../hooks/usePageSubtitle';
import { useToast } from '../hooks/useToast';
import { formatDateLabel, greeting, localDateString, weekdaySummary } from '../lib/date';
import { tap } from '../lib/sound';
import { formatKm } from '../lib/geo';
import type { Habit } from '../types';

function frequencyLabel(habit: { frequencyType: string; weekdays: number[] }): string {
  if (habit.frequencyType === 'daily') return '每天';
  if (habit.frequencyType === 'weekdays') return weekdaySummary(habit.weekdays);
  return '每周';
}

/** 小苗生长阶段：由历史总打卡数决定，和之前一致，只是图形换了配色 */
function stageOf(totalCheckins: number): number {
  if (totalCheckins >= 80) return 4;
  if (totalCheckins >= 30) return 3;
  if (totalCheckins >= 10) return 2;
  if (totalCheckins >= 3) return 1;
  return 0;
}

/**
 * 今日页（方案 §5.2 布局 A「进度 + 下一步」）
 *
 * 首屏只放四件事，按优先级：
 *   1) 今日完成 X / Y      → Hero 里的 96px 进度环
 *   2) 下一步动作          → 一个主按钮（全宽 48px）
 *   3) 专注 / 跑步 / 学习  → 一卡三列指标条
 *   4) 待完成习惯（可直接勾）→ 64px 行 + 44px 勾选热区
 *
 * 问候与日期上移为导航副标题（不在卡内），已完成习惯折到列表底部。
 * 这样首屏只有一个视觉焦点，不再出现「问候 / 进度 / 小苗 / 主按钮」四个同权重元素。
 */
export default function TodayPage() {
  const { habits, error, refresh, checkIn, uncheck } = useHabits();
  const { showToast } = useToast();
  const navigate = useNavigate();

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
  /* 打卡成功的一次性弹跳（只在点按瞬间触发，加载时不弹） */
  const [bumpId, setBumpId] = useState<number | null>(null);
  /* 已完成习惯默认收起：不抢占首屏 */
  const [showDone, setShowDone] = useState(false);

  const totalCheckins = useMemo(
    () => habits.reduce((sum, h) => sum + h.stats.totalCheckins, 0),
    [habits]
  );
  const stage = stageOf(totalCheckins);
  const total = habits.length;
  const doneCount = habits.filter((h) => h.stats.todayDone).length;
  const remaining = total - doneCount;
  const allDone = total > 0 && remaining === 0;

  const pendingHabits = useMemo(() => habits.filter((h) => !h.stats.todayDone), [habits]);
  const doneHabits = useMemo(() => habits.filter((h) => h.stats.todayDone), [habits]);

  /* 副标题：一句话说清「现在几点 + 还剩多少」，日期跟在后面。
     方案 P2-07：原来「今日 / 日期 / 晚上好 / 已完成」四处重复表达同一件事。 */
  const subtitle = useMemo(() => {
    if (total === 0) return `${greeting()}，今天还没有习惯`;
    const state = allDone ? '今天全部完成' : `今天还剩 ${remaining} 项`;
    return `${greeting()}，${state} · ${formatDateLabel(localDateString())}`;
  }, [allDone, remaining, total]);
  usePageSubtitle(subtitle);

  const loadFailed = Boolean(error) && habits.length === 0;
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  /* 主按钮按上下文切换：没有习惯→去创建；全部完成→再来一轮；其余→开始专注 */
  const cta = total === 0
    ? { label: '创建第一个习惯', to: '/habits' }
    : allDone
      ? { label: '再专注一轮', to: '/timer' }
      : { label: '开始专注', to: '/timer' };

  async function toggle(habit: Habit) {
    if (pendingId !== null) return;
    const wasDone = habit.stats.todayDone;
    setPendingId(habit.id);
    setRowError(null);
    try {
      if (wasDone) {
        const changed = await uncheck(habit);
        if (!changed) {
          /* 幂等撤销：本来就没有打卡记录。别报「已撤销」，那是在骗人（P0-02） */
          setRowError({ id: habit.id, message: '今天还没有打卡，不需要撤销。' });
          showToast('今天还没有打卡', { variant: 'warning' });
          return;
        }
        tap(6);
        showToast('已撤销打卡', { variant: 'info' });
      } else {
        await checkIn(habit);
        setBumpId(habit.id);
        tap(12);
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

  function renderHabitRow(habit: Habit) {
    const done = habit.stats.todayDone;
    const pending = pendingId === habit.id;
    const weekProgress = `${habit.stats.weekCount}/${habit.stats.weekTarget}`;
    return (
      <div key={habit.id} className={`habit-row${done ? ' done' : ''}`}>
        <span className="habit-icon" aria-hidden="true">
          <HabitIcon icon={habit.icon} />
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
            <span className="sr-only">天连续</span>
          </span>
        )}
        {/* 打卡按钮独立于整行：原来整行是一个 button，点名字就误打卡 */}
        <button
          type="button"
          className="check-btn"
          aria-pressed={done}
          aria-label={
            done
              ? `撤销打卡：${habit.name}，已完成`
              : `打卡：${habit.name}，未完成`
          }
          disabled={pending}
          aria-busy={pending}
          onClick={() => void toggle(habit)}
        >
          <span
            className={`check-circle${done ? ' checked' : ''}${
              bumpId === habit.id ? ' bump' : ''
            }`}
            onAnimationEnd={() =>
              setBumpId((current) => (current === habit.id ? null : current))
            }
          >
            {pending ? (
              <span className="spinner" aria-hidden="true" />
            ) : done ? (
              <Check size={16} strokeWidth={3} aria-hidden="true" />
            ) : null}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="page page-today">
      {/* ── Hero：进度环 + 一句话 + 一个主按钮（问候与日期已在导航副标题里）
             还没有习惯时**不渲染 Hero**：否则它和下面的空状态会各说一遍
             「先种下一件小事 + 创建第一个习惯」，首屏出现两个一样的主按钮。 ── */}
      {total > 0 && (
        <section className={`today-hero glass-card${allDone ? ' is-full' : ''}`}>
          <div className="today-hero-top">
            {/* 环只画进度弧，数字放在环**外面**。
                真机实测（PDVM00 / 字体放大 2 倍）：Android WebView 的字体放大只放大文字，
                不放大 rem 长度 —— 环还是 96px，而 "0/2" 变成 64px，放在环里必然溢出/被裁。
                这也是方案 §5.5「200% 字号 → 指标条转纵向」的同一个根因。 */}
            <ProgressRing
              className="today-hero-ring"
              size={96}
              stroke={8}
              progress={doneCount / total}
              label={`今日完成 ${doneCount} 项，共 ${total} 项，剩余 ${remaining} 项`}
              role="progressbar"
            />

            <div className="today-hero-metrics">
              <span className="hero-count">
                <strong className="num">{doneCount}</strong>
                <span className="hero-count-total num">/ {total}</span>
              </span>
              <span className="hero-count-label">已完成</span>
            </div>

            <span className="today-hero-sprout" aria-hidden="true">
              <Sprout stage={allDone ? 4 : Math.max(1, stage)} size={88} />
            </span>
          </div>

          <p className="today-hero-line">
            {allDone ? (
              <>
                <strong>
                  {total}/{total}，今天满格。
                </strong>{' '}
                小苗开花了，明天继续。
              </>
            ) : (
              <>
                还有 <strong className="num">{remaining}</strong> 项待完成
                {stage >= 3 ? '，坚持得不错。' : '，继续保持。'}
              </>
            )}
          </p>

          <Link to={cta.to} className="today-cta">
            <Timer size={18} aria-hidden="true" />
            {cta.label}
          </Link>
        </section>
      )}

      {/* ── 指标条：一卡三列，数字等宽，单位第二行；零值有语义文案 ── */}
      <section className="today-progress" aria-label="今天的进度" aria-live="polite">
        {summaryLoading ? (
          <SkeletonIndicator />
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
          <div className="today-progress-group">
            <Link to="/timer" className="progress-cell">
              <span className="progress-label">今日专注</span>
              <strong className="num">{summary.focusMinutes}</strong>
              <span className={`progress-unit${summary.focusMinutes === 0 ? ' is-zero' : ''}`}>
                {summary.focusMinutes === 0 ? '先来 25 分钟' : '分钟'}
              </span>
            </Link>
            <Link to="/run" className="progress-cell">
              <span className="progress-label">今日跑步</span>
              <strong className="num">{formatKm(summary.runDistanceMeters)}</strong>
              <span
                className={`progress-unit${summary.runDistanceMeters === 0 ? ' is-zero' : ''}`}
              >
                {summary.runDistanceMeters === 0 ? (
                  '今天还没跑'
                ) : (
                  <>
                    公里 · <span className="num">{summary.runCount}</span> 次
                  </>
                )}
              </span>
            </Link>
            <Link to="/english" className="progress-cell">
              <span className="progress-label">今日学习</span>
              <strong className="num">{summary.studyQuestions}</strong>
              <span className={`progress-unit${summary.studyQuestions === 0 ? ' is-zero' : ''}`}>
                {summary.studyQuestions === 0 ? (
                  '还没开始'
                ) : (
                  <>
                    题 · <span className="num">{summary.studyCount}</span> 套
                  </>
                )}
              </span>
            </Link>
          </div>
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
        ) : total === 0 ? (
          <EmptyState
            illustration={<Sprout stage={2} size={120} />}
            title="还没有习惯"
            description="先种下一件 2 分钟能完成的小事。每天完成一次，就会长成统计页的那张热力图。"
            primary={{ label: '创建第一个习惯', onClick: () => navigate('/habits') }}
            secondary={{ label: '用模板开始', onClick: () => navigate('/habits') }}
          />
        ) : (
          <div className="habit-group">
            {pendingHabits.map(renderHabitRow)}

            {pendingHabits.length === 0 && (
              <div className="habit-row done">
                <span className="habit-icon" aria-hidden="true">
                  <Sprout stage={4} size={24} />
                </span>
                <span className="habit-main">
                  <span className="habit-name">今天的习惯都完成了</span>
                  <span className="habit-meta">明天继续，别把连续记录断掉。</span>
                </span>
              </div>
            )}

            {doneHabits.length > 0 && (
              <>
                <button
                  type="button"
                  className="done-toggle"
                  aria-expanded={showDone}
                  onClick={() => setShowDone((value) => !value)}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                  已完成 <span className="num">{doneHabits.length}</span> 项
                </button>
                {showDone && doneHabits.map(renderHabitRow)}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
