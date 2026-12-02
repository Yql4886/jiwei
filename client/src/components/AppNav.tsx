import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, Settings } from 'lucide-react';
import { consumeBackGuard, resolveBackTarget } from '../lib/backButton';
import { usePageSubtitleValue } from '../hooks/usePageSubtitle';
import { formatDateLabel, localDateString, weekdayNames } from '../lib/date';

interface NavMeta {
  title: string;
  subtitle?: string;
  /** true = 根页签：无返回、右侧齿轮、显示 Large Title */
  root?: boolean;
  /** 是否显示 Large Title（操作页为 false） */
  large?: boolean;
  /** 深链直入时的父路由 */
  fallback?: string;
}

/**
 * 顶部导航：根页签 = Large Title + 齿轮；二级页 = 返回 + 内联标题；
 * 沉浸页（跑步实时等）只留安全区占位。
 */
export default function AppNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const barRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const meta = getMeta(location.pathname);
  const large = Boolean(meta?.large);
  /* 副标题可以由页面自己声明（今日页要用真实剩余项数拼一句话） */
  const pageSubtitle = usePageSubtitleValue();
  const subtitle = pageSubtitle ?? meta?.subtitle;

  /* 滚动后栏变毛玻璃；大标题被栏盖住后才显示内联标题。
     不用固定阈值：今日页内容短时最大只能滚 44px，固定 64 会让标题永远不出现。
     但必须带 scrollY > 0 守卫：收紧大标题上边距后，标题顶边正好等于
     导航栏底边，不加守卫的话首屏就会出现「今日」重复两次（内联标题 + 大标题）。 */
  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 4;
      setScrolled(scrolled);
      const barBottom = barRef.current?.getBoundingClientRect().bottom ?? 0;
      /* 用大标题的**底边**判断折叠：等到整块标题滚出栏底才显示内联标题。
         用顶边会出现「大标题被切一半 + 内联标题同时出现」的双标题帧
         （真机上首页只能滚 26px，这一帧会一直停在那儿）。 */
      const titleBottom = titleRef.current?.getBoundingClientRect().bottom ?? -Infinity;
      setCollapsed(scrolled && titleBottom <= barBottom);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [meta?.title]);

  /* 实测头部高度写入 --header-h：字体放大时 sticky 信息条不会被压在头部下面 */
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const apply = () => {
      const h = el.getBoundingClientRect().height;
      /* 二级页占位高度可能是 0：必须写入 0，否则会沿用上一页的 53px */
      document.documentElement.style.setProperty('--header-h', `${Math.round(h)}px`);
    };
    apply();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    observer?.observe(el);
    window.addEventListener('orientationchange', apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener('orientationchange', apply);
    };
  }, [meta?.title]);

  /* 未匹配的沉浸页（跑步实时等）不套导航，只留安全区占位；
     同时把 --header-h 校正为占位高度，避免 sticky 条沿用上一页的头部高度。 */
  if (!meta) return <div className="app-nav-spacer" ref={barRef} aria-hidden="true" />;

  const showInline = !large || collapsed;

  function goBack() {
    /* 页面自己的返回守卫（进行中的跑步、未保存的记录）优先于导航 */
    if (consumeBackGuard()) return;
    /* 按路由层级回退，而不是 navigate(-1)：
       浏览历史里可能夹着别的 Tab，按历史回会让用户觉得"返回键乱跳"（D-11） */
    const target = resolveBackTarget(location.pathname);
    navigate(target ?? meta?.fallback ?? '/');
  }

  return (
    <>
      <header className={`app-nav-bar${scrolled ? ' scrolled' : ''}`} ref={barRef}>
        {meta.root ? (
          <span className="nav-slot" aria-hidden="true" />
        ) : (
          <button type="button" className="nav-back" onClick={goBack} aria-label="返回">
            <ChevronLeft size={26} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        <span className={`nav-title${showInline ? ' visible' : ''}`}>{meta.title}</span>

        {meta.root ? (
          <Link to="/settings" className="nav-action" aria-label="设置">
            <Settings size={20} aria-hidden="true" />
          </Link>
        ) : (
          <span className="nav-slot" aria-hidden="true" />
        )}
      </header>

      {large && (
        <div className={`large-title-block${meta.root ? ' wide' : ''}`}>
          <h1 className="large-title" ref={titleRef}>{meta.title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
      )}
    </>
  );
}

function getMeta(pathname: string): NavMeta | null {
  const today = localDateString();
  const weekday = weekdayNames()[new Date().getDay()];

  const roots: Record<string, NavMeta> = {
    '/': { title: '今日', subtitle: `${formatDateLabel(today)} · 星期${weekday}`, root: true, large: true },
    '/run': { title: '跑步', root: true, large: true },
    '/english': { title: '英语', root: true, large: true },
    '/habits': { title: '习惯', root: true, large: true },
    '/stats': { title: '统计', root: true, large: true },
  };

  if (roots[pathname]) return roots[pathname];

  const secondary: Record<string, NavMeta> = {
    '/settings': { title: '设置', large: true, fallback: '/' },
    '/timer': { title: '专注', large: false, fallback: '/' },
    '/run/history': { title: '跑步历史', large: false, fallback: '/run' },
    '/english/dict': { title: '词典', large: false, fallback: '/english' },
    '/english/exam': { title: '模考', large: false, fallback: '/english' },
    '/english/ielts': { title: '雅思', large: false, fallback: '/english' },
    '/english/ielts/reading': { title: '阅读', large: false, fallback: '/english/ielts' },
    '/english/ielts/listening': { title: '听力', large: false, fallback: '/english/ielts' },
    '/english/ielts/writing': { title: '写作', large: false, fallback: '/english/ielts' },
    '/english/ielts/speaking': { title: '口语', large: false, fallback: '/english/ielts' },
  };
  if (secondary[pathname]) return secondary[pathname];

  /* 动态二级路由：详情 / 答题 / 成绩 */
  if (/^\/run\/\d+$/.test(pathname)) {
    return { title: '跑步记录', large: false, fallback: '/run/history' };
  }
  if (/^\/english\/exam\/[^/]+$/.test(pathname)) {
    return { title: '答题', large: false, fallback: '/english/exam' };
  }
  if (/^\/english\/attempt\/\d+$/.test(pathname)) {
    return { title: '成绩', large: false, fallback: '/english/exam' };
  }
  if (/^\/english\/ielts\/listening\/paper\/[^/]+$/.test(pathname)) {
    return { title: '真题模考', large: false, fallback: '/english/ielts/listening' };
  }
  if (/^\/english\/ielts\/attempt\/\d+$/.test(pathname)) {
    return { title: '雅思成绩', large: false, fallback: '/english/ielts' };
  }

  /* /run/live 与其余沉浸页保持无导航 */
  return null;
}
