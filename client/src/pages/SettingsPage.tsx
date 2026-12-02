import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  BellRing,
  CircleCheck,
  HardDrive,
  MapPin,
  Mic,
  Moon,
  Sun,
  TriangleAlert,
} from 'lucide-react';
import PermissionNotice from '../components/PermissionNotice';
import AudioLibraryPanel from '../components/AudioLibraryPanel';
import DataBackupPanel from '../components/DataBackupPanel';
import { useHabits } from '../hooks/useHabits';
import { useTheme } from '../hooks/useTheme';
import { isNative } from '../lib/native';
import { isSecure } from '../lib/permission';
import { checkAlertPermission, type AlertPermissionStatus } from '../lib/timerAlerts';
import {
  openAppDetailsSettings,
  openLocationSettings,
  openNotificationSettings,
} from '../lib/appSettings';

type ThemeMode = 'auto' | 'light' | 'dark';

/** 能力状态：图标 + 语义色，不再是整行亮绿色（方案 P2-02） */
function StatusPill({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={`status-pill${ok ? ' is-ok' : ' is-warn'}`}>
      {ok ? (
        <CircleCheck size={14} aria-hidden="true" />
      ) : (
        <TriangleAlert size={14} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}

export default function SettingsPage() {
  const { themeMode, setThemeMode } = useTheme();
  const { habits } = useHabits();
  const [themeBusy, setThemeBusy] = useState<ThemeMode | null>(null);
  /* 真实通知权限：从系统设置返回后要重读，否则页面会一直显示上一次的结论（P2-05） */
  const [notifStatus, setNotifStatus] = useState<AlertPermissionStatus | 'unknown'>('unknown');
  const reminderCount = habits.filter((h) => h.reminderEnabled && h.reminderTime).length;

  const secure = isSecure();
  const native = isNative();
  const geoSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  const micSupported =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => {
    if (!native) return;
    let alive = true;
    const sync = () => {
      void checkAlertPermission().then((status) => {
        if (alive) setNotifStatus(status);
      });
    };
    sync();
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [native]);

  async function chooseTheme(mode: ThemeMode) {
    if (themeBusy) return;
    setThemeBusy(mode);
    try {
      await setThemeMode(mode);
    } finally {
      setThemeBusy(null);
    }
  }

  /* 状态只说结论，不再把「浏览器会询问 / 非安全上下文」这类实现细节整行铺出来。
     一句话说明放在能力列表下方的 hint 里，最多两行。 */
  const locationOk = secure && geoSupported;
  const micOk = secure && micSupported;

  const reminderText =
    !native
      ? '仅页面内提示'
      : notifStatus === 'granted'
        ? '已开启'
        : notifStatus === 'denied'
          ? '已关闭'
          : notifStatus === 'prompt'
            ? '未请求'
            : '检查中…';
  const reminderOk = native && notifStatus === 'granted';

  return (
    <div className="page">
      {/* 无账号体系：这里不放头像/用户名，只说明数据在哪 */}
      <section className="group">
        <div className="group-row">
          <h2 className="settings-brand">积微 · 单机模式</h2>
          <p className="muted">
            习惯、打卡、专注与跑步记录都存在本机，无需账号，也不会自动上传到任何服务器。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>外观</h2>
        </div>
        <div className="group">
          <div className="group-row settings-appearance">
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
        </div>
      </section>

      {/* 主题色模块已按方案 6.6 删除：只保留一套「积微青 + 晨光橙」。
          旧版本存在本地的 accent 值在读取时直接忽略，设置页不再出现入口。 */}

      <section className="section">
        <div className="section-head">
          <h2>本机能力</h2>
        </div>
        <div className="group">
          <ul className="capability-list">
            <li>
              <span className="capability-label">
                <MapPin size={16} aria-hidden="true" />
                定位
              </span>
              <span className="capability-value">
                <StatusPill ok={locationOk}>
                  {!secure
                    ? '不可用'
                    : !geoSupported
                      ? '这台设备没有定位'
                      : '可用'}
                </StatusPill>
                {native && (
                  <button
                    className="btn btn-ghost btn-small"
                    onClick={() => void openLocationSettings()}
                  >
                    去设置
                  </button>
                )}
              </span>
            </li>
            <li>
              <span className="capability-label">
                <Mic size={16} aria-hidden="true" />
                麦克风
              </span>
              <span className="capability-value">
                <StatusPill ok={micOk}>
                  {!secure ? '不可用' : !micSupported ? '这台设备没有麦克风' : '可用'}
                </StatusPill>
                {native && (
                  <button
                    className="btn btn-ghost btn-small"
                    onClick={() => void openAppDetailsSettings()}
                  >
                    去设置
                  </button>
                )}
              </span>
            </li>
            <li>
              <span className="capability-label">
                <HardDrive size={16} aria-hidden="true" />
                录音保存
              </span>
              <span className="capability-value">
                <StatusPill ok={false}>仅当前页面</StatusPill>
              </span>
            </li>
            <li>
              <span className="capability-label">
                <BellRing size={16} aria-hidden="true" />
                打卡提醒
              </span>
              <span className="capability-value">
                <StatusPill ok={reminderOk}>{reminderText}</StatusPill>
                {native && (
                  <button
                    className="btn btn-ghost btn-small"
                    onClick={() => void openNotificationSettings()}
                  >
                    去开启
                  </button>
                )}
              </span>
            </li>
          </ul>
          {!secure && (
            <div className="group-row">
              <PermissionNotice kind="insecure" subject="location" />
            </div>
          )}
          {!native && (
            <div className="group-row">
              <p className="field-hint">
                定位与录音要求安全上下文（<code>https://</code> 或 <code>localhost</code>）。
                用局域网 IP 的 <code>http://</code> 打开会被系统直接拒绝，重试无效，需要换地址。
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>提醒</h2>
        </div>
        <div className="group">
          <div className="group-row">
            <p>
              已启用 <strong className="num">{reminderCount}</strong> 个习惯提醒。
            </p>
            <p className="field-hint">
              {native
                ? '到点会发送系统通知；首次使用会请求通知权限，之后可在系统设置里关闭。'
                : '提醒只在积微页面打开时以横幅形式出现——关掉页面（或切到别的应用）就收不到。'}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>雅思音频库</h2>
        </div>
        <AudioLibraryPanel />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>数据</h2>
        </div>
        <div className="group">
          <div className="group-row">
            {/* 整句话放在一个段落里渲染：以前文本节点和 <code> 各自成了 flex 子项，
                于是「一句话」被排成并排三列，看起来支离破碎（D-06） */}
            <div className="settings-line">
              <HardDrive size={16} aria-hidden="true" />
              <p>
                {native ? (
                  <>
                    习惯、打卡与专注记录都在手机本地的应用数据库里，不需要电脑，也不会上传。
                    卸载 App 会连同数据一起清掉。
                  </>
                ) : (
                  <>
                    习惯、打卡与专注记录都存在本机数据库目录 <code>server/data</code>
                    ，备份这个目录即可备份全部数据。
                  </>
                )}
              </p>
            </div>
          </div>

          <DataBackupPanel />
        </div>
      </section>
    </div>
  );
}
