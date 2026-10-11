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
import type { Profile } from '../types';

interface ProfileContextValue {
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  patch: (patch: Partial<Profile>) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

/** 单机版没有登录态，这里只负责取本机用户的资料（用户名 / 主题偏好）。 */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: Profile }>('/me');
      setProfile(data.user);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patch = useCallback((next: Partial<Profile>) => {
    setProfile((prev) => (prev ? { ...prev, ...next } : prev));
  }, []);

  const value = useMemo(
    () => ({ profile, loading, refresh, patch }),
    [profile, loading, refresh, patch]
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile 必须在 ProfileProvider 内使用');
  return ctx;
}
