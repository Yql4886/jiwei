import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { Bell, X } from 'lucide-react';
import AppNav from './components/AppNav';
import BottomNav from './components/BottomNav';
import ErrorBoundary from './components/ErrorBoundary';
import InlineBanner from './components/InlineBanner';
import { SkeletonPage, SkeletonToday } from './components/Skeleton';
import { HabitsProvider, useHabits } from './hooks/useHabits';
import { PageSubtitleProvider } from './hooks/usePageSubtitle';
import { useTextZoom } from './hooks/useTextZoom';
import { ProfileProvider } from './hooks/useProfile';
import { ThemeProvider, useTheme } from './hooks/useTheme';
import {
  ToastProvider,
  useToast,
  type ToastItem,
  type ToastVariant,
} from './hooks/useToast';
import TodayPage from './pages/TodayPage';
import { localDateString } from './lib/date';
import { applyNativeStatusBar, isNative } from './lib/native';
import { installBackButton, noteRoute } from './lib/backButton';
import { syncNativeReminders } from './lib/reminders';
import { useFocusWatcher } from './hooks/useTimerMachine';
import { beep, vibrate } from './lib/sound';

// 首屏只加载今日页，其余页面按需分包
const TimerPage = lazy(() => import('./pages/TimerPage'));
const HabitsPage = lazy(() => import('./pages/HabitsPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const RunPage = lazy(() => import('./pages/RunPage'));
const RunLivePage = lazy(() => import('./pages/RunLivePage'));
const RunHistoryPage = lazy(() => import('./pages/RunHistoryPage'));
const RunDetailPage = lazy(() => import('./pages/RunDetailPage'));
const EnglishHomePage = lazy(() => import('./pages/EnglishHomePage'));
const DictPage = lazy(() => import('./pages/DictPage'));
const ExamListPage = lazy(() => import('./pages/ExamListPage'));
const ExamTakePage = lazy(() => import('./pages/ExamTakePage'));
const AttemptResultPage = lazy(() => import('./pages/AttemptResultPage'));
const IeltsHomePage = lazy(() => import('./pages/IeltsHomePage'));
const IeltsReadingPage = lazy(() => import('./pages/IeltsReadingPage'));
const IeltsListeningPage = lazy(() => import('./pages/IeltsListeningPage'));
const IeltsPaperPage = lazy(() => import('./pages/IeltsPaperPage'));
const IeltsWritingPage = lazy(() => import('./pages/IeltsWritingPage'));
const IeltsSpeakingPage = lazy(() => import('./pages/IeltsSpeakingPage'));
const IeltsAttemptPage = lazy(() => import('./pages/IeltsAttemptPage'));

interface ReminderItem {
  id: number;
  name: string;
  icon: string;
  /** true = 到点时页面不在前台，回到前台后补发 */
  late: boolean;
}

/** 页面内提醒：到点弹横幅（非系统推送，见方案 TC-PRM-011 / D-09） */
function ReminderBanner() {
  const { habits } = useHabits();
  const [queue, setQueue] = useState<ReminderItem[]>([]);
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      // 去重键改用**本地日期**：原来用 toISOString() 取的是 UTC 日期，
      // 在 UTC+8 的 00:00–08:00 会落到「昨天」，导致跨日漏发或重复提醒
      const today = localDateString(now);
      const due: ReminderItem[] = [];
      for (const habit of habits) {
        if (!habit.reminderEnabled || !habit.reminderTime) continue;
        const [hour, minute] = habit.reminderTime.split(':').map(Number);
        const target = hour * 60 + minute;
        const diff = nowMinutes - target;
        // 只补发最近 90 分钟内错过的提醒，避免一打开页面就被历史提醒刷屏
        if (diff < 0 || diff > 90) continue;
        const key = `${today}-${habit.id}`;
        if (firedRef.current.has(key)) continue;
        firedRef.current.add(key);
        due.push({ id: habit.id, name: habit.name, icon: habit.icon, late: diff > 0 });
      }
      if (due.length === 0) return;
      // 同一分钟内的多个习惯排队展示，不再互相覆盖
      setQueue((prev) => {
        const fresh = due.filter((item) => !prev.some((shown) => shown.id === item.id));
        return fresh.length === 0 ? prev : [...prev, ...fresh];
      });
      beep();
      vibrate();
    };

    check();
    const timer = window.setInterval(check, 30_000);
    // 回到前台立即补一次检查：后台被节流时整分钟都可能被跳过
    const onForeground = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onForeground);
    window.addEventListener('focus', onForeground);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onForeground);
      window.removeEventListener('focus', onForeground);
    };
  }, [habits]);

  const current = queue[0];
  /* 原生壳用系统本地通知，不再叠一层页面内横幅 */
  if (isNative()) return null;
  if (!current) return null;

  return (    <div className="reminder-banner">
      <Bell size={18} />
      <div>
        <strong>{current.icon} {current.name}</strong>
        <span>{current.late ? '刚错过打卡提醒，现在补上' : '到打卡时间了'}</span>
      </div>
      <button className="btn btn-ghost" onClick={() => setQueue((prev) => prev.slice(1))}>
        {queue.length > 1 ? `知道了（还有 ${queue.length - 1} 条）` : '知道了'}
      </button>
    </div>
  );
}

/** 原生壳：把习惯提醒同步成本地系统通知（Web 端 no-op） */
function NativeReminderSync() {
  const { habits } = useHabits();
  const { showToast } = useToast();
  const deniedRef = useRef(false);
  const signature = habits
    .filter((habit) => habit.reminderEnabled && habit.reminderTime)
    .map((habit) => `${habit.id}:${habit.name}:${habit.reminderTime}`)
    .join('|');

  useEffect(() => {
    if (!isNative()) return;
    void syncNativeReminders(habits).then((result) => {
      /* 权限被拒不能静默：用户以为提醒开着，实际不会响。一次会话只提示一次 */
      if (result === 'denied' && !deniedRef.current) {
        deniedRef.current = true;
        showToast('系统通知权限未开启，打卡提醒暂时不会出现', { variant: 'warning' });
      }
    });
    // 只在提醒配置变化时重排；习惯对象本身每次刷新都会换引用
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  /* 回到前台再补排一次：系统清掉闹钟（重启、省电策略、用户清理）后，
     只要用户打开过 App，提醒就还能活下去 */
  useEffect(() => {
    if (!isNative()) return;
    const rearm = () => {
      if (document.visibilityState !== 'visible') return;
      void syncNativeReminders(habits);
    };
    let remove: (() => void) | undefined;
    void import('@capacitor/app')
      .then(({ App: CapApp }) => {
        const handle = CapApp.addListener('appStateChange', (state) => {
          if (state.isActive) rearm();
        });
        remove = () => void handle.then((item) => item.remove());
      })
      .catch(() => {
        /* 没有 App 插件时退回 visibilitychange */
      });
    document.addEventListener('visibilitychange', rearm);
    return () => {
      document.removeEventListener('visibilitychange', rearm);
      remove?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return null;
}

/**
 * 专注计时的全局对账器。
 *
 * 为什么挂在 Shell 而不是计时页：完成判定必须与「当前在哪个页面」无关 ——
 * 用户在设置页、在统计页、甚至冷启动后直接进今日页，都要能把已经到点的专注结算掉。
 *
 * 点击系统通知进入 App：跳到计时页（该轮已经结算完，页面会直接显示下一阶段）。
 */
function FocusTimerWatcher() {
  useFocusWatcher();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNative()) return;
    let remove: (() => void) | null = null;
    let disposed = false;
    void import('@capacitor/local-notifications')
      .then(({ LocalNotifications }) =>
        LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
          const route = (action.notification.extra as { route?: string } | undefined)?.route;
          if (route) navigate(route);
        })
      )
      .then((handle) => {
        if (disposed) void handle.remove();
        else remove = () => void handle.remove();
      })
      .catch(() => {
        /* 插件缺失时忽略 */
      });
    return () => {
      disposed = true;
      remove?.();
    };
  }, [navigate]);

  return null;
}

/** 全局离线提示：说清哪些能用、哪些不能。提醒只是页面内提示，不是系统通知 */
function OfflineBanner() {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => {
      setOnline(false);
      setDismissed(false);
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (online || dismissed) return null;
  return (
    <div className="app-banner">
      <InlineBanner variant="offline" onDismiss={() => setDismissed(true)}>
        {/* 这段文案必须如实：目前**只有跑步轨迹**有本机暂存（runDraft），
            打卡 / 专注记录 / 交卷都直接打服务端，离线时不会记上。
            原来写「打卡可以继续：会先记在本机」是不实承诺。 */}
        <strong>当前处于离线状态。</strong>
        跑步轨迹会先暂存在本机，恢复网络后可以重试保存。打卡、专注记录与交卷都需要联网，
        现在操作不会记上，等恢复网络再试。
      </InlineBanner>
    </div>
  );
}

const ROOT_PATHS = new Set(['/', '/run', '/english', '/habits', '/stats']);

const TOAST_VARIANT_CLASS: Record<ToastVariant, string> = {
  info: '',
  success: 'toast-ok',
  warning: 'toast-warn',
  danger: 'toast-bad',
};

/** Toast 容器：一个 aria-live 区域 + 只展示队首 + 可选动作 */
function ToastRegion({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  const head = toasts[0];
  const hasDanger = toasts.some((item) => item.variant === 'danger');
  return (
    <div
      className="toast-region"
      role="status"
      aria-live={hasDanger ? 'assertive' : 'polite'}
    >
      {head && (
        <div
          className={`toast ${TOAST_VARIANT_CLASS[head.variant]}${
            head.action ? ' toast-act' : ''
          }`}
        >
          <span className="toast-bar" aria-hidden="true" />
          <span className="toast-msg">{head.message}</span>
          {head.action && (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => {
                head.action?.onClick();
                onDismiss(head.id);
              }}
            >
              {head.action.label}
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            onClick={() => onDismiss(head.id)}
            aria-label="关闭提示"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/** 骨架屏超过 1.5s 才出现的说明（方案 P1-17）：
 *  真机冷启动实测 8–10 秒（PGlite 首次初始化），这几秒里如果只有一个静止骨架，
 *  用户会以为卡死。文案如实说「在准备本地数据」，不承诺秒开。 */
function SlowLoadHint({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <p className="loading-hint" role="status">
      正在准备本地数据…
    </p>
  );
}

function Shell() {
  const { loading } = useHabits();
  /* 系统字体放大只放大文字、不放大 rem（见 hooks/useTextZoom.ts）：
     打上 data-textzoom 让 CSS 走大字排版 */
  useTextZoom();
  const [slowLoad, setSlowLoad] = useState(false);
  useEffect(() => {
    if (!loading) {
      setSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowLoad(true), 1500);
    return () => window.clearTimeout(timer);
  }, [loading]);
  const { toasts, dismissToast, showToast } = useToast();
  const { effectiveTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  /* 返回键回调里要读到**最新**的路由，不能闭包住第一次渲染时的值 */
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;
  /* 记住最近停留的 Tab 首页：设置/计时页从任意 Tab 进来，返回时回那个 Tab */
  noteRoute(location.pathname);
  /* 前进右滑入、返回左滑入、根页签淡入；方向对了，转场才像真的"翻页" */
  const routeClass = ROOT_PATHS.has(location.pathname)
    ? 'route-fade'
    : navigationType === 'POP'
      ? 'route-back'
      : 'route-slide';

  /* 原生状态栏跟随主题；跑步实时页固定浅底，所以强制定为浅色样式 */
  useEffect(() => {
    const live = location.pathname === '/run/live';
    void applyNativeStatusBar(live ? 'light' : effectiveTheme);
  }, [location.pathname, effectiveTheme]);

  /* 首屏数据就绪 → 通知 App 内启动页淡出（方案 §4.1：总时长 ≤1.8s）。
     启动页自己也带硬超时，所以这里丢了事件也不会卡住。 */
  useEffect(() => {
    if (loading) return;
    (window as { __jiweiReady?: boolean }).__jiweiReady = true;
    window.dispatchEvent(new Event('jiwei:ready'));
  }, [loading]);

  /* 原生壳：接管 Android 返回键（弹层优先 → 路由层级回退 → 两次连按退出） */
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void installBackButton({
      getPath: () => pathRef.current,
      navigate: (path) => navigate(path),
      onExitHint: () => showToast('再按一次返回键退出积微', { variant: 'info' }),
    }).then((fn) => {
      if (cancelled) fn();
      else dispose = fn;
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [navigate, showToast]);

  if (loading) {
    /* 首屏用骨架屏，不是空白页也不是裸文字（方案 §5.1 硬规则 1）。
       今日页的骨架与真布局 1:1，加载完不会整块跳动（P1-17）。 */
    const isHome = location.pathname === '/';
    return (
      <div className="app-shell">
        <AppNav />
        <main className="app-main">
          <SlowLoadHint visible={slowLoad} />
          {isHome ? <SkeletonToday /> : <SkeletonPage cards={2} />}
        </main>
        {location.pathname !== '/run/live' && <BottomNav />}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <AppNav />
      <main className="app-main">
        {/* key 绑定路由：页面崩了以后只要切到别的页签就自动恢复，不用刷新整站 */}
        <ErrorBoundary
          key={location.pathname}
          title="这个页面没能正常显示"
          onGoHome={() => navigate('/')}
        >
          <Suspense fallback={<SkeletonPage cards={1} />}>
            <div key={location.pathname} className={routeClass}>
              <Routes>
              <Route path="/" element={<TodayPage />} />
              <Route path="/run" element={<RunPage />} />
              <Route path="/run/live" element={<RunLivePage />} />
              <Route path="/run/history" element={<RunHistoryPage />} />
              <Route path="/run/:id" element={<RunDetailPage />} />
              <Route path="/english" element={<EnglishHomePage />} />
              <Route path="/english/dict" element={<DictPage />} />
              <Route path="/english/exam" element={<ExamListPage />} />
              <Route path="/english/exam/:paperId" element={<ExamTakePage />} />
              <Route path="/english/attempt/:id" element={<AttemptResultPage />} />
              <Route path="/english/ielts" element={<IeltsHomePage />} />
              <Route path="/english/ielts/reading" element={<IeltsReadingPage />} />
              <Route path="/english/ielts/listening" element={<IeltsListeningPage />} />
              <Route path="/english/ielts/listening/paper/:id" element={<IeltsPaperPage />} />
              <Route path="/english/ielts/writing" element={<IeltsWritingPage />} />
              <Route path="/english/ielts/speaking" element={<IeltsSpeakingPage />} />
              <Route path="/english/ielts/attempt/:id" element={<IeltsAttemptPage />} />
              <Route path="/timer" element={<TimerPage />} />
              <Route path="/habits" element={<HabitsPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
      {location.pathname !== '/run/live' && <BottomNav />}
      <ReminderBanner />
      <NativeReminderSync />
      <FocusTimerWatcher />
      <OfflineBanner />
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ProfileProvider>
        <HabitsProvider>
          <ThemeProvider>
            <PageSubtitleProvider>
              <Shell />
            </PageSubtitleProvider>
          </ThemeProvider>
        </HabitsProvider>
      </ProfileProvider>
    </ToastProvider>
  );
}
