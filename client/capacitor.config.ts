import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jiwei.app',
  appName: '积微',
  webDir: 'dist',
  plugins: {
    /* 首帧就按 viewport-fit=cover 处理安全区，避免启动时顶栏跳一下 */
    SystemBars: {
      initialViewportFitValueHint: 'cover',
    },
    LocalNotifications: {
      /* 通知栏图标：纯白单色 drawable；着色用品牌青（浅底上可读） */
      smallIcon: 'ic_stat_jiwei',
      iconColor: '#0E7C7B',
    },
    StatusBar: {
      overlaysWebView: false,
      /* 深色文字配浅底；运行时由主题逻辑覆盖 */
      style: 'DARK',
      backgroundColor: '#F7F9F9',
    },
  },
};

export default config;
