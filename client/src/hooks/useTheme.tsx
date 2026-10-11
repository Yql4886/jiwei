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
import { useProfile } from './useProfile';
import { useToast } from './useToast';

type ThemeMode = 'auto' | 'light' | 'dark';

interface ThemeContextValue {
  themeMode: ThemeMode;
  effectiveTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveAuto(): 'light' | 'dark' {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? 'light' : 'dark';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, patch } = useProfile();
  const { showToast } = useToast();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('auto');
  const [autoTheme, setAutoTheme] = useState<'light' | 'dark'>(resolveAuto);

  useEffect(() => {
    if (profile) setThemeModeState(profile.themeMode);
  }, [profile]);

  useEffect(() => {
    const timer = window.setInterval(() => setAutoTheme(resolveAuto()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const effectiveTheme = themeMode === 'auto' ? autoTheme : themeMode;

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', effectiveTheme === 'light' ? '#f7f8f6' : '#12151a');
  }, [effectiveTheme]);

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      const previous = themeMode;
      setThemeModeState(mode);
      patch({ themeMode: mode });
      try {
        await api.put<{ themeMode: ThemeMode }>('/me/theme', { themeMode: mode });
      } catch {
        // 写库失败就回滚：否则界面显示新主题、服务端仍是旧值，刷新后又变回旧主题
        setThemeModeState(previous);
        patch({ themeMode: previous });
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
