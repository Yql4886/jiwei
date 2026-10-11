import { ChartColumn, Footprints, Languages, ListChecks, Sun } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', label: '今日', icon: Sun },
  { to: '/run', label: '跑步', icon: Footprints },
  { to: '/english', label: '英语', icon: Languages },
  { to: '/habits', label: '习惯', icon: ListChecks },
  { to: '/stats', label: '统计', icon: ChartColumn },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <item.icon size={21} strokeWidth={2} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

