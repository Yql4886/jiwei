# 积微 · 实测数据（benchmarks）

> 这是一页**可复现**的数字表：每条都写明测量命令、设备与测量日期。
> 简历/README 里出现的每个数字都应该能从这一页找到出处。
>
> 测量日期：**2026-12-02** ｜ 代码状态：工作区未提交（HEAD = `311fd89` + 172 处改动）
> 冷启动一项的被测 APK 构建于 2026-11-28（`versionName 1.1` / `versionCode 2`），与当前工作区源码存在少量差异；
> 其余指标均在当前工作区实测。

## 一、运行性能

| 指标 | 实测值 | 怎么测的 |
| --- | --- | --- |
| 冷启动首帧（Android） | **1.30 s**（3 次：1.87 / 1.30 / 1.30，取中位） | `adb shell am force-stop com.jiwei.app` 后 `am start -W -n com.jiwei.app/.MainActivity`，读 `TotalTime` |
| 测试机 | OPPO PDVM00 / ColorOS V11.1 / Android 11 / WebView 146 / 720×1600 | `adb devices` + `dumpsys package` |
| 服务端启动 → `/api/healthz` 200 | **1.90 s**（含 PGlite 初始化与迁移） | 冷启动 `node server/dist/index.js`，100 ms 轮询健康检查 |
| 首屏关键资源（gzip） | **102.8 KB** | `index.html` 1.1 + `index.js` 26.9 + `react.js` 53.0 + `icons.js` 6.0 + `index.css` 15.8 |
| 应用代码产物 | **1.04 MB / 59 文件** | `client/dist/assets` |
| 网页形态 `client/dist` | **48.67 MB**，其中 **47.4 MB 是 72 套真题的页面图**（按需加载，不进首屏） | `Get-ChildItem client\dist -Recurse \| Measure-Object Length -Sum` |
| Android APK | **61.36 MB**（`versionName 1.1` / `versionCode 2`） | `app-debug.apk` |

> ⚠️ **未测**：首帧到「数据就绪」的耗时。历史文档记录骨架屏约 7–10 s（2026-11-25，OPPO 冷启动），
> 本轮没有重测，不写进简历；要写就先补测。跑步 GPS 精度、耗电、长距离分段性能同样未量化。

## 二、质量门禁

| 指标 | 实测值 | 命令 |
| --- | --- | --- |
| 服务端单测 | **130 例通过 / 12 文件 / 86.0 s** | `npm --prefix server test` |
| App 内后端单测 | **10 例通过 / 1 文件 / 3.4 s** | 同上（会一起跑） |
| 合计 | **140 例全过，0 失败** | |
| 类型检查 | **0 error**（server + client 双端） | `npm run typecheck` |
| 生产冒烟 | **14/14 通过**（退出码 = 失败项数） | `powershell -File scripts\smoke.ps1` |
| GitHub Actions CI | **首次全绿：6 步全过，214 s**（2026-12-04，run 47329239171；含健康检查与 14 项冒烟） | push 到 `main` |
| 计时状态机断言 | 22 项（不需要浏览器） | `scripts/verify-timer-machine.mts`（本轮未跑） |

题库相关的硬断言也在单测里：**72 套 / 18 本真题全部可判分**（剑 4–21，剑 12 套号为 Test 5–8）。

## 三、规模

| 项 | 数值 | 口径 |
| --- | --- | --- |
| 手写源码 | **24,863 行 / 137 文件** | `client/src` + `server/src`，排除 `*generated*`、`ecdict` |
| 其中客户端 | 21,512 行 / 100 文件 | `client/src` |
| 其中服务端 | 44,192 行 / 43 文件 | `server/src`（含 1.8 MB ECDICT 生成库 + 255 KB 真题数据） |
| 页面 | **21 个** | `client/src/pages/*.tsx` |
| 测试代码 | 1,983 行 / 14 文件 | `server/test` |
| 工程脚本 | 2,929 行 / 20 文件 | `scripts` |
| 原生侧 | 1,604 行 / 72 文件 | `client/android/app/src` |
| 项目文档 | **28 篇 Markdown / 约 5.3k 行**（含 ADR、发布说明、演示脚本） | `docs/**/*.md` |
| 仓库体积 | **739 个纳入版本控制的文件 / 33.3 MB 工作树**（不含 `node_modules`、`dist`、Android 构建产物、真题页与音频） | `git ls-files` + 逐文件大小 |
| Git | 41 次提交 / 1 个 tag（`v1.0.0`） | `git rev-list --count HEAD` |

## 四、内容与素材

| 项 | 数值 | 出处 |
| --- | --- | --- |
| 真题题库 | 72 套 / 18 本（剑 4–21），全部 `scored` | 单测断言 + `ieltsPapers.generated.ts` |
| 真题答案文件 | 144 个，`check-answers.py` 0 问题 | `scripts/check-answers.py` |
| 雅思音频 | 约 1.4 GB / 17 本单册包，**不随仓库与安装包分发** | `docs/雅思音频分发方案.md` |
| 内置离线词库 | ECDICT 裁剪版（1.8 MB 生成文件） | `scripts/build-ecdict.mjs` |
| 兼容闸门 | WebView 97（32 位）下 PGlite 无法分配 WASM 内存 → 升级到 146 后可用 | `docs/…兼容性闸门` / 知识库笔记 |

## 五、复现方式

```powershell
# 构建（server 先、client 后；两者共用 client/dist，见 README）
npm run build

# 单测 + 类型检查
npm --prefix server test
npm run typecheck

# 生产冒烟（脚本会自己起服务、跑完自动停）
powershell -ExecutionPolicy Bypass -File scripts\smoke.ps1

# Android 冷启动
$adb = "$env:LOCALAPPDATA\jiwei-toolchain\android-sdk\platform-tools\adb.exe"
& $adb shell am force-stop com.jiwei.app
& $adb shell am start -W -n com.jiwei.app/.MainActivity
```

## 六、数字怎么用（写简历时）

- **别写**「包体 0.39 MB」——那是 2026-10 的旧值；现在应用代码 1.04 MB、首屏 gzip 102.8 KB。
- **可以写**「首屏关键资源压到 gzip 102.8 KB，48 MB 真题页面图全部按需加载」。
- **可以写**「冷启动首帧 1.3 s（中端 Android 11 真机）」——但别和「骨架屏 7–10 s」混用，那是另一个指标，且未重测。
- 「140 例测试」「72 套可判分」「61 MB APK」都是可复现的硬数字，随便用。
