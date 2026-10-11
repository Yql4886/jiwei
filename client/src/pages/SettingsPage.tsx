import { useState } from 'react';
import { HardDrive, Moon, Sun } from 'lucide-react';
import PermissionNotice from '../components/PermissionNotice';
import { useHabits } from '../hooks/useHabits';
import { useTheme } from '../hooks/useTheme';
import { isSecure } from '../lib/permission';

type ThemeMode = 'auto' | 'light' | 'dark';

export default function SettingsPage() {
  const { themeMode, setThemeMode } = useTheme();
  const { habits } = useHabits();
  const [themeBusy, setThemeBusy] = useState<ThemeMode | null>(null);
  const reminderCount = habits.filter((h) => h.reminderEnabled && h.reminderTime).length;

  const secure = isSecure();
  const geoSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  const micSupported =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  async function chooseTheme(mode: ThemeMode) {
    if (themeBusy) return;
    setThemeBusy(mode);
    try {
      await setThemeMode(mode);
    } finally {
      setThemeBusy(null);
    }
  }

  const locationText = !secure
    ? '需要 HTTPS —— 当前地址是非安全上下文，浏览器已直接禁用'
    : !geoSupported
      ? '这台设备没有定位能力'
      : '可用（首次使用时浏览器会询问）';
  const micText = !secure
    ? '需要 HTTPS —— 当前地址是非安全上下文，浏览器已直接禁用'
    : !micSupported
      ? '这台设备没有麦克风'
      : '可用（首次使用时浏览器会询问）';

  return (
    <div className="page">
      {/* 无账号体系：这里不放头像/用户名，只说明数据在哪 */}
      <section className="glass-card settings-card">
        <h2>本机数据 · 单机模式</h2>
        <p className="muted">
          习惯、打卡、专注与跑步记录都存在本机数据库，无需账号，也不会自动上传到任何服务器。
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>外观</h2>
        </div>
        <div className="glass-card settings-card">
          <div className="segmented settings-segmented" role="group" aria-label="主题">
            <button
              className={themeMode === 'auto' ? 'active' : ''}
              aria-pressed={themeMode === 'auto'}
              aria-busy={themeBusy === 'auto'}
              disabled={themeBusy !== null}
              onClick={() => void chooseTheme('auto')}
            >
              <Sun size={16} aria-hidden="true" />
              自动
            </button>
            <button
              className={themeMode === 'light' ? 'active' : ''}
              aria-pressed={themeMode === 'light'}
              aria-busy={themeBusy === 'light'}
              disabled={themeBusy !== null}
              onClick={() => void chooseTheme('light')}
            >
              浅色
            </button>
            <button
              className={themeMode === 'dark' ? 'active' : ''}
              aria-pressed={themeMode === 'dark'}
              aria-busy={themeBusy === 'dark'}
              disabled={themeBusy !== null}
              onClick={() => void chooseTheme('dark')}
            >
              <Moon size={16} aria-hidden="true" />
              深色
            </button>
          </div>
          {/* 必须写清规则，否则用户会以为是 bug */}
          <p className="field-hint">
            自动模式：按本机时间 <strong>6:00–18:00</strong> 用浅色，其余时间用深色；
            <strong>不跟随系统深色偏好</strong>。跨过 18:00 会自动切换，不必手动改。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>本机能力</h2>
        </div>
        <div className="glass-card settings-card">
          <ul className="capability-list">
            <li>
              <span>定位</span>
              <strong className={secure && geoSupported ? 'ok-text' : 'warn-text'}>
                {locationText}
              </strong>
            </li>
            <li>
              <span>麦克风</span>
              <strong className={secure && micSupported ? 'ok-text' : 'warn-text'}>{micText}</strong>
            </li>
            <li>
              <span>录音保存</span>
              <strong className="warn-text">只存在当前页面，刷新或离开即失效</strong>
            </li>
            <li>
              <span>打卡提醒</span>
              <strong className="warn-text">只在页面打开时以横幅出现，不是系统通知</strong>
            </li>
          </ul>
          {!secure && <PermissionNotice kind="insecure" subject="location" />}
          <p className="field-hint">
            浏览器规定：只有 <code>https://</code> 或 <code>localhost</code> 属于安全上下文，
            才允许定位与录音。用局域网 IP 的 <code>http://</code> 打开时会被浏览器直接拒绝，
            <strong>重试无效</strong>，需要换地址。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>提醒</h2>
        </div>
        <div className="glass-card settings-card">
          <p>
            已启用 <strong className="num">{reminderCount}</strong> 个习惯提醒。
          </p>
          <p className="field-hint">
            提醒只在积微页面打开时以横幅形式出现——关掉页面（或切到别的应用）就收不到，
            积微没有系统级推送能力，也不会申请通知权限。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>数据</h2>
        </div>
        <div className="glass-card settings-card">
          <p className="settings-line">
            <HardDrive size={16} aria-hidden="true" />
            习惯、打卡与专注记录都存在本机数据库目录 <code>server/data</code>，备份这个目录即可备份全部数据。
          </p>
        </div>
      </section>
    </div>
  );
}
