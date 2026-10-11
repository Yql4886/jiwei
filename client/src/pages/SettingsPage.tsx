import { HardDrive, Moon, Sun, User } from 'lucide-react';
import { useHabits } from '../hooks/useHabits';
import { useProfile } from '../hooks/useProfile';
import { useTheme } from '../hooks/useTheme';

export default function SettingsPage() {
  const { profile } = useProfile();
  const { themeMode, setThemeMode } = useTheme();
  const { habits } = useHabits();
  const reminderCount = habits.filter((h) => h.reminderEnabled && h.reminderTime).length;

  return (
    <div className="page">
      <section className="profile-card glass-card">
        <div className="profile-avatar">
          <User size={26} />
        </div>
        <div>
          <h2>{profile?.username ?? '本机用户'}</h2>
          <p className="profile-meta">单机模式 · 数据保存在本机</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>外观</h2>
        </div>
        <div className="glass-card settings-card">
          <div className="segmented settings-segmented">
            <button
              className={themeMode === 'auto' ? 'active' : ''}
              onClick={() => void setThemeMode('auto')}
            >
              <Sun size={16} />
              自动
            </button>
            <button
              className={themeMode === 'light' ? 'active' : ''}
              onClick={() => void setThemeMode('light')}
            >
              浅色
            </button>
            <button
              className={themeMode === 'dark' ? 'active' : ''}
              onClick={() => void setThemeMode('dark')}
            >
              <Moon size={16} />
              深色
            </button>
          </div>
          <p className="muted">自动模式：白天浅色，18:00 后自动切到深色。</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>提醒</h2>
        </div>
        <div className="glass-card settings-card">
          <p>
            已启用 <strong>{reminderCount}</strong> 个习惯提醒；页面打开时会在设定时间响铃提醒。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>数据</h2>
        </div>
        <div className="glass-card settings-card">
          <p className="settings-line">
            <HardDrive size={16} />
            习惯、打卡与专注记录都存在本机数据库，无需账号也不会上传。
          </p>
        </div>
      </section>
    </div>
  );
}
