import { useEffect, useRef } from 'react';
import { ChartColumn, Footprints, Languages, ListChecks, Sun } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { tap } from '../lib/sound';

const items = [
  { to: '/', label: '今日', icon: Sun },
  { to: '/run', label: '跑步', icon: Footprints },
  { to: '/english', label: '英语', icon: Languages },
  { to: '/habits', label: '习惯', icon: ListChecks },
  { to: '/stats', label: '统计', icon: ChartColumn },
];

export default function BottomNav() {
  const innerRef = useRef<HTMLDivElement | null>(null);

  /* 实测 TabBar 高度写入 --tabbar-h：底部操作条靠它贴边。
     写死 48px 会在字体放大/不同机型上留缝或压住页签（P1-03）。 */
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const apply = () => {
      const h = el.getBoundingClientRect().height;
      document.documentElement.style.setProperty('--tabbar-h', `${Math.round(h)}px`);
    };
    apply();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    observer?.observe(el);
    window.addEventListener('orientationchange', apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener('orientationchange', apply);
    };
  }, []);

  return (
    <nav className="bottom-nav" aria-label="主导航">
      <div className="bottom-nav-inner" ref={innerRef}>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            onClick={() => tap(6)}
          >
            <item.icon size={21} strokeWidth={2} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

