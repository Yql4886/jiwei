# iOS 预案（暂不做，但先把路留出来）

本文件是「将来要出 iOS 版时，哪些东西必须重写、哪些可以直接复用」的清单，
按**成本从低到高**排。当前代码里所有 Android 专属实现都收在三个文件里，
没有散落到业务逻辑中 —— 这是刻意的，为的就是这份清单成立。

---

## 一、可以直接复用的（约 70% 的业务代码）

| 层 | 说明 |
| --- | --- |
| React 页面与路由 | 全部复用，包括 `useTimerMachine` 这套计时状态机（它只依赖一个「单调时钟」抽象） |
| 计时状态机 `client/src/lib/timerMachine.ts` | 纯逻辑 + localStorage，与平台无关 |
| 提醒调度 `client/src/lib/timerAlerts.ts` | 用的是 Capacitor `LocalNotifications`，iOS 有同名实现（只是没有「精确闹钟」概念） |
| 前台服务之外的一切 | 打卡、统计、词典、模考、雅思题库、跑步数据层 |
| 数据层 | App 内 PGlite 走 IndexedDB，iOS 的 WKWebView 同样支持；不需要改成 SQLite 原生 |
| 主题 / 配色 / 200% 字号布局 | 纯 CSS |

## 二、必须重写或补一个 iOS 实现的（当前是 Android 专属）

| 能力 | 当前实现 | iOS 对应做法 | 成本 |
| --- | --- | --- | --- |
| 单调时钟 | `JiweiClockPlugin.java` → `SystemClock.elapsedRealtime()` | `mach_continuous_time()`（含深睡）或 `CACurrentMediaTime()`；只需 20 行 Swift | 低 |
| 后台定位 | `RunLocationService.java`（location 前台服务 + 常驻通知） | `CLLocationManager` + `allowsBackgroundLocationUpdates = true` + `UIBackgroundModes: location`，授权要「始终允许」 | 中 |
| 结束提醒 | 精确闹钟 + 渠道 + `res/raw` 铃声 | `UNUserNotificationCenter` 的 `UNTimeIntervalNotificationTrigger`（精度足够番茄钟）；铃声放 bundle，`.caf`/`.aiff` | 低 |
| 音频后台播放 | `navigator.mediaSession`（WKWebView 不支持） | `MPNowPlayingInfoCenter` + `MPRemoteCommandCenter` 写一个插件 | 中 |
| 返回键 | `lib/backButton.ts` 监听 Android 返回键 | iOS 没有硬件返回：靠顶部返回按钮（已有）+ 边缘右滑手势（`UINavigationController` 交互式返回，Capacitor 默认不提供） | 中 |
| 常驻通知 | 跑步前台服务通知 | iOS 没有「常驻通知」；替代是状态栏的蓝色定位指示 + 锁屏的实时活动（Live Activity，iOS 16.1+） | 高（可选） |
| 状态栏 | `@capacitor/status-bar` | 同一插件支持 iOS，`setStyle` 语义相同 | 低 |
| 出包 | `scripts/build-apk.ps1`（JDK + Android SDK） | 只能在 macOS：`npx cap add ios` + Xcode + 签名证书；需要一台 Mac 或云构建（Codemagic / GitHub Actions macOS runner） | 中（一次性） |

## 三、为 iOS 留的「接口缝」（现在就已经是这么写的）

1. **时钟是抽象的**：`client/src/lib/timerClock.ts` 暴露 `monotonicNow()`，
   iOS 只要注册一个同名 Capacitor 插件（方法名 `elapsedRealtime`），`timerClock.ts` 一行都不用改。
2. **定位是抽象的**：`client/src/lib/nativeLocation.ts` 是一层薄封装，
   iOS 侧实现同样的 `start/stop/drain/openLocationSettings` 即可，`useRunTracker` 不用动。
3. **提醒是 Capacitor 官方插件**：换成 iOS 只是平台差异，调用代码不变。
4. **平台判断集中在 `lib/native.ts`**（`isNative()` / `nativePlatform()`），没有到处写 `Platform.OS === 'android'`。
5. **数据形态不依赖平台**：App 版数据在 PGlite（IndexedDB），换到 iOS 不需要迁移格式。

## 四、如果要开工，建议的顺序

1. 先出「只读」版本：`npx cap add ios` + Xcode 构建跑通（1 天）；
2. 补 `JiweiClock` 的 Swift 实现（半小时）—— 计时立刻可用；
3. 补 `LocalNotifications` 的 iOS 渠道/权限差异（半天）；
4. 跑通「锁屏 25 分钟到点提醒」再上其它；
5. 定位后台与音频后台最后做（工作量最大，且与 Apple 审核的权限说明相关）。

## 五、现在**不要**做的事

- 不要为了 iOS 提前把 Android 能力砍掉（例如把前台服务改成纯 WebView 方案）——
  那会让 D-03「锁屏跑步轨迹连续」在 Android 上不成立，而 Android 是本轮唯一的目标平台。
- 不要把 `navigator.mediaSession` 换成原生播放器 —— 当前 Web 与 Android 都能用，
  iOS 再单独加插件即可。

---

**结论**：iOS 的增量成本主要在**后台定位**与**音频后台控制**两处，
其余是「补一个几十行的原生插件」。当前代码结构已经把这部分隔离好了，
真要做的时候不需要重构业务层。
