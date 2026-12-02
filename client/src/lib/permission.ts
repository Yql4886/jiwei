/**
 * 权限失败的归类（docs/UI-方案-iOS风格.md §4.5）。
 *
 * 判定顺序**必须**是：
 *   1) 非安全上下文   —— HTTP / 局域网 IP，浏览器直接禁用权限，与用户操作无关
 *   2) 设备不支持     —— 没有 geolocation / 没有麦克风
 *   3) 用户拒绝       —— PERMISSION_DENIED
 *   4) 暂时性错误     —— 取不到 / 超时：不换文案，继续重试
 *
 * 为什么顺序重要：手机上用 http://192.168.x.x 打开时，浏览器会直接拒绝定位，
 * 旧实现一律报「定位权限被拒绝」，把环境限制说成用户误操作（测试方案 TC-RISK-010/034）。
 */
import { isNative } from './native';

export type PermissionKind = 'insecure' | 'unsupported' | 'denied' | 'transient';
export type PermissionSubject = 'location' | 'microphone';

export function isSecure(): boolean {
  if (typeof window === 'undefined') return true;
  // localhost 也算安全上下文，isSecureContext 已经是最终结论
  return window.isSecureContext !== false;
}

export function classifyPermission(input: {
  /** 该能力是否存在（'geolocation' in navigator / getUserMedia 可用） */
  supported: boolean;
  /** 浏览器给的错误码是否表示用户拒绝 */
  denied?: boolean;
}): PermissionKind {
  if (!isSecure()) return 'insecure';
  if (!input.supported) return 'unsupported';
  if (input.denied) return 'denied';
  return 'transient';
}

/** 页面加载/开始记录时先判断一次：还没申请就能知道的两类原因 */
export function initialPermissionKind(supported: boolean): PermissionKind | null {
  if (!isSecure()) return 'insecure';
  if (!supported) return 'unsupported';
  return null;
}

const SUBJECT_WORD: Record<PermissionSubject, string> = {
  location: '定位',
  microphone: '麦克风',
};

interface Copy {
  title: string;
  body: string;
  /** 主按钮。insecure 下不给「重试」当主按钮——重试无用 */
  primary?: 'retry' | 'howto';
  primaryLabel?: string;
  /** 降级继续 */
  fallbackLabel: string;
}

export function permissionCopy(
  kind: PermissionKind,
  subject: PermissionSubject,
  native: boolean = isNative()
): Copy {
  const word = SUBJECT_WORD[subject];
  const degrade = subject === 'location' ? '只记时长，继续' : '只计时不录音';

  if (kind === 'insecure') {
    return {
      title: '当前地址不是 HTTPS',
      body: `浏览器在非 HTTPS 页面直接禁用了${word}——这不是你点了拒绝。用 https:// 打开，或用 adb reverse 把端口映射到 localhost，然后再回来。`,
      primary: 'howto',
      primaryLabel: '怎么开 HTTPS',
      fallbackLabel: degrade,
    };
  }
  if (kind === 'unsupported') {
    return {
      title: subject === 'location' ? '这台设备没有定位能力' : '这台设备没有麦克风',
      body:
        subject === 'location'
          ? '本次只记录时长与阶段。想要轨迹请换一台设备打开。'
          : '本次只计时、不录音。想练口语录音请换一台设备打开。',
      fallbackLabel: degrade,
    };
  }
  if (kind === 'denied') {
    /* App 里没有「地址栏站点设置」这回事，入口在系统设置 */
    const where = native
      ? subject === 'location'
        ? '在「设置 → 应用 → 积微 → 权限」里把「位置信息」改为允许，再回来点重试。'
        : '在「设置 → 应用 → 积微 → 权限」里把「麦克风」改为允许，再回来点重试。'
      : subject === 'location'
        ? '在浏览器地址栏左侧的站点设置里把「位置」改为允许，再点重试。'
        : '在浏览器地址栏左侧的站点设置里把「麦克风」改为允许，再点重试。';
    return {
      title: `${word}权限被拒绝`,
      body: `本次${subject === 'location' ? '只记录时长与阶段，不画轨迹' : '只计时、不录音'}。${where}`,
      primary: 'retry',
      primaryLabel: `重新申请${word}`,
      fallbackLabel: degrade,
    };
  }
  return {
    title: `暂时取不到${word}`,
    body: `正在重试。本次仍会记录时长与阶段，不影响已经记下的内容。`,
    primary: 'retry',
    primaryLabel: '再试一次',
    fallbackLabel: degrade,
  };
}
