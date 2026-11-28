# 积微 · 仓库内的代理约定（AGENTS.md）

给在这个仓库里工作的 AI 会话（DSH / Claude Code / 其他）的补充约定。
全局规则见 `~/.dsh/AGENTS.md`；本文件只写「这个仓库特有、踩过就知道疼」的事实。

## 一、真机测试（OPPO PDVM00，Android 11，720×1600）

- 设备 serial `90487af7`；adb 在 `%LOCALAPPDATA%\jiwei-toolchain\android-sdk\platform-tools\adb.exe`。
- **锁屏是 4 位 PIN，PIN 不在本仓库里**（仓库可能公开）。解锁：

  ```
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\unlock-device.ps1 -Pin <PIN>
  ```

  也可以先 `$env:JIWEI_DEVICE_PIN='<PIN>'` 再不带 `-Pin` 跑（本机只装了 Windows PowerShell 5.1，没有 `pwsh`）。
  PIN 与完整解锁步骤的权威记录在本地知识库
  `G:\Obsidian\project 1\project 1\软件开发\积微 App 真机测试（adb 驱动与 Word 报告生成）.md`「八、测试机与解锁」。
- **`adb shell input keyevent 26` 是开关，不是「关屏」**：按两次 = 息屏→亮屏→锁屏，App 会被锁屏盖住。
  所以测「息屏继续播放」前先把解锁脚本准备好；测完立刻解锁再截图。
- 锁屏状态下 `adb exec-out screencap` 只能拍到锁屏页，CDP `Page.captureScreenshot` 会挂住 —— 这是拍不到，不是 App 崩了。
- 判定解锁成功：`dumpsys window | grep -e isKeyguardShowing` 输出 `isKeyguardShowing=false`。
- 截图约定：必须经 `cmd /c` 重定向，否则 PNG 会被当成文本写坏：

  ```
  cmd /c ""%LOCALAPPDATA%\jiwei-toolchain\android-sdk\platform-tools\adb.exe" -s 90487af7 exec-out screencap -p > .logs\device-shots\xxx.png"
  ```

## 二、构建（两种形态共用 `client/dist`）

```powershell
npm --prefix client run build                            # 之后 dist = 网页版
$env:VITE_INAPP='true'; npm --prefix client run build    # 之后 dist = App 版
```

打完 APK 若要跑网页版/冒烟，**必须重跑不带 `VITE_INAPP` 的那条**，否则 `dist` 还是 App 版（内嵌 PGlite、无 HTTP 后端）。

## 三、端口与进程

- `npm run dev` 起前端（`client`，5173）+ 后端（`server`，3001）；停：`node scripts/stop-dev.mjs`。
- 真机 CDP：`node scripts/device-cdp.mjs [eval|shot|act]`，先用 `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` 接通。

## 四、产物落盘

- 生成的报告/方案文档放 `C:\Users\Yql\Documents\`（Word COM 落盘，文件名别带空格/下划线，带分隔符会卡死 —— 见知识库）。
- 设备截图与临时产物放 `.logs\`（已 gitignore 时不提交）。

## 五、提交纪律

- 这个仓库有大量未提交的进行中改动；**不要 `git stash` / `git checkout -- .` / 批量回滚**，只动你被要求动的那几个文件。
