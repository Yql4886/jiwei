import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Settings, X } from 'lucide-react';
import BottomNav from './components/BottomNav';
import ErrorBoundary from './components/ErrorBoundary';
import InlineBanner from './components/InlineBanner';
import { SkeletonPage } from './components/Skeleton';
import Sprout from './components/Sprout';
import { HabitsProvider, useHabits } from './hooks/useHabits';
import { ProfileProvider } from './hooks/useProfile';
import { ThemeProvider } from './hooks/useTheme';
import {
  ToastProvider,
  useToast,
  type ToastItem,
  type ToastVariant,
} from './hooks/useToast';
import TodayPage from './pages/TodayPage';
import { localDateString } from './lib/date';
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
  if (!current) return null;

  return (
    <div className="reminder-banner">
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

/** 顶部导航栏滚动后才出现毛玻璃与分割线（iOS 观感） */
function useScrolledHeader(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return scrolled;
}

/**
 * 实测头部高度写入 --header-h。
 * 为什么不能写死：字体放大到 200% 时头部会变高，考试页那条 sticky 信息条
 * 如果还用固定偏移就会被压在头部下面（原实现假设头部正好 48px）。
 */
function useMeasuredHeader(): (el: HTMLElement | null) => void {
  const [headerEl, setHeaderEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!headerEl) return;
    const apply = () => {
      const h = headerEl.getBoundingClientRect().height;
      if (h > 0) {
        document.documentElement.style.setProperty('--header-h', `${Math.round(h)}px`);
      }
    };
    apply();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(apply);
      observer.observe(headerEl);
    }
    window.addEventListener('orientationchange', apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener('orientationchange', apply);
    };
  }, [headerEl]);

  return setHeaderEl;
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

function Shell() {
  const { loading } = useHabits();
  const { toasts, dismissToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const scrolled = useScrolledHeader();
  const setHeaderEl = useMeasuredHeader();

  if (loading) {
    /* 首屏用骨架屏，不是空白页也不是裸文字（方案 §5.1 硬规则 1） */
    return (
      <div className="app-shell">
        <header className="app-header" ref={setHeaderEl}>
          <span className="brand">
            <Sprout stage={2} size={34} />
            <span>积微</span>
          </span>
        </header>
        <main className="app-main">
          <SkeletonPage cards={2} />
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className={`app-header${scrolled ? ' scrolled' : ''}`} ref={setHeaderEl}>
        <Link to="/" className="brand">
          <Sprout stage={2} size={34} />
          <span>积微</span>
        </Link>
        <Link to="/settings" className="icon-button" aria-label="设置">
          <Settings size={20} />
        </Link>
      </header>
      <main className="app-main">
        {/* key 绑定路由：页面崩了以后只要切到别的页签就自动恢复，不用刷新整站 */}
        <ErrorBoundary
          key={location.pathname}
          title="这个页面没能正常显示"
          onGoHome={() => navigate('/')}
        >
          <Suspense fallback={<SkeletonPage cards={1} />}>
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
              <Route path="/english/ielts/writing" element={<IeltsWritingPage />} />
              <Route path="/english/ielts/speaking" element={<IeltsSpeakingPage />} />
              <Route path="/english/ielts/attempt/:id" element={<IeltsAttemptPage />} />
              <Route path="/timer" element={<TimerPage />} />
              <Route path="/habits" element={<HabitsPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <BottomNav />
      <ReminderBanner />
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
            <Shell />
          </ThemeProvider>
        </HabitsProvider>
      </ProfileProvider>
    </ToastProvider>
  );
}
