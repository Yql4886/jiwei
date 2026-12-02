import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api';
import { applyNativeStatusBar } from '../lib/native';
import { useProfile } from './useProfile';
import { useToast } from './useToast';

export type ThemeMode = 'auto' | 'light' | 'dark';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  effectiveTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * 自动模式：按本机时间 6:00–18:00 用浅色。
 * 不跟随系统深色偏好 —— 这是产品需求（方案 §1.3 A4 / §8.5），
 * 改这里之前先确认设置页的说明文字还是不是这句话。
 */
function resolveAuto(): 'light' | 'dark' {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? 'light' : 'dark';
}

/**
 * 首帧就从 localStorage 读主题模式（index.html 的首帧脚本写的是同一个键）。
 *
 * 不这么做的话：首帧按 'auto' 渲染（夜里=深色），等 profile 读完再翻成用户选的浅色，
 * 慢设备上（真机冷启动 8–10 秒）会看到「先深后浅」闪一下。
 */
function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem('jiwei.theme');
    if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored;
  } catch {
    /* 隐私模式读不到 */
  }
  return 'auto';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, patch } = useProfile();
  const { showToast } = useToast();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredMode);
  const [autoTheme, setAutoTheme] = useState<'light' | 'dark'>(resolveAuto);

  useEffect(() => {
    if (!profile) return;
    setThemeModeState(profile.themeMode);
    /* 立刻写进 localStorage：index.html 的首帧脚本读的就是这个键。
       不写的话，冷启动时首帧按「自动」渲染（夜里=深色），等 profile 读完再翻成用户选的主题，
       慢设备上会看到明显的「先深后浅」闪一下。 */
    try {
      localStorage.setItem('jiwei.theme', profile.themeMode);
    } catch {
      /* 隐私模式写不进去，忽略 */
    }
    /* 旧版本的 accent 字段仍然可能存在数据库里：读取时直接忽略（方案 6.6
       「旧 accent 数据在升级时回落到默认青」）。不在 UI 里暴露，也不写回。 */
  }, [profile]);

  useEffect(() => {
    const timer = window.setInterval(() => setAutoTheme(resolveAuto()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const effectiveTheme = themeMode === 'auto' ? autoTheme : themeMode;

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      /* 只跟随明暗：状态栏底色是页面底色，不是主色。
         启动页期间（dataset.splash）系统导航条必须与 3D 静帧同色，
         否则底部会露出 30dp 的页面底色横条（见 AppSplash 的注释）。 */
      const splashing = document.documentElement.dataset.splash === '1';
      meta.setAttribute(
        'content',
        splashing ? '#0b2426' : effectiveTheme === 'light' ? '#f7f9f9' : '#0e1414'
      );
    }
    /* 原生壳的状态栏也要跟着换：浅色主题必须「浅底 + 深色图标」（P1-09）。
       之前这个函数写好了却**没有任何调用方**，所以浅色主题下状态栏一直是深底白字。 */
    void applyNativeStatusBar(effectiveTheme);
  }, [effectiveTheme]);

  /* 安全区只算一层（方案 P1-14）：
     原生状态栏用 overlay 模式（见 lib/native.ts 的注释：Android 11 上
     setBackgroundColor 无效，只有让 WebView 铺到状态栏下面才能同色），
     此时 WebView 会自己报出顶部 inset，所以 --safe-top 保持 env(safe-area-inset-top)。
     千万不要在这里再把它置 0 —— 那会让标题钻到状态栏底下（真机实测过）。 */

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      const previous = themeMode;
      setThemeModeState(mode);
      patch({ themeMode: mode });
      try {
        localStorage.setItem('jiwei.theme', mode);
      } catch {
        /* 忽略 */
      }
      try {
        await api.put<{ themeMode: ThemeMode }>('/me/theme', { themeMode: mode });
      } catch {
        // 写库失败就回滚：否则界面显示新主题、服务端仍是旧值，刷新后又变回旧主题
        setThemeModeState(previous);
        patch({ themeMode: previous });
        try {
          localStorage.setItem('jiwei.theme', previous);
        } catch {
          /* 忽略 */
        }
        showToast('主题没能保存，已还原为原来的设置');
      }
    },
    [patch, showToast, themeMode]
  );

  const value = useMemo(
    () => ({ themeMode, effectiveTheme, setThemeMode }),
    [themeMode, effectiveTheme, setThemeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return ctx;
}
