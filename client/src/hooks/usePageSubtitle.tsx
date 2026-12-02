import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * 顶部导航的副标题由**页面**决定，而不是 AppNav 里写死的路由表。
 *
 * 为什么需要：方案 P1-02 / P2-07 要求「问候上移为副标题、日期并入副标题、
 * 合并成一句『晚上好，今天还剩 2 项』」。这句话依赖今天的打卡数据，
 * 只有今日页自己知道；路由表里写死会变成「晚上好」和真实进度不一致。
 */
interface SubtitleContextValue {
  subtitle: string | null;
  setSubtitle: (value: string | null) => void;
}

const SubtitleContext = createContext<SubtitleContextValue | null>(null);

export function PageSubtitleProvider({ children }: { children: ReactNode }) {
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const value = useMemo(() => ({ subtitle, setSubtitle }), [subtitle]);
  return <SubtitleContext.Provider value={value}>{children}</SubtitleContext.Provider>;
}

/** 页面调用：传 null 表示交还给路由表的默认副标题 */
export function usePageSubtitle(text: string | null | undefined): void {
  const ctx = useContext(SubtitleContext);
  const setSubtitle = ctx?.setSubtitle;
  useEffect(() => {
    if (!setSubtitle) return;
    setSubtitle(text ?? null);
    return () => setSubtitle(null);
  }, [setSubtitle, text]);
}

/** AppNav 调用：读取当前页面声明的副标题 */
export function usePageSubtitleValue(): string | null {
  const ctx = useContext(SubtitleContext);
  return ctx?.subtitle ?? null;
}
