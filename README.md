# 积微 · jiwei

[![CI](https://github.com/Yql4886/jiwei/actions/workflows/ci.yml/badge.svg)](https://github.com/Yql4886/jiwei/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Yql4886/jiwei)](https://github.com/Yql4886/jiwei/releases)

> 积微成著。*《荀子·强国》：「能积微者速成。」*

**一个离线优先的个人效率 App**：专注计时（番茄钟）＋ 习惯打卡 ＋ 户外跑步 ＋ 英语备考（词典 / 四六级 / 雅思真题）。

Web 与 Android **共用同一套后端逻辑**；手机端不依赖服务器，断网可用，数据留在本机。

`主形态：React 18 + Express + PGlite` ｜ `移动端：Capacitor 8 + WebView 内 PGlite`

[English](README.en.md) ｜ [实测数据](docs/benchmarks.md) ｜ [文档索引](docs/README.md)

<p align="center">
  <img src="docs/readme/01-today.png" width="150" alt="今日页" />
  <img src="docs/readme/02-timer.png" width="150" alt="专注计时" />
  <img src="docs/readme/03-run.png" width="150" alt="跑步详情" />
  <img src="docs/readme/04-ielts-score.png" width="150" alt="雅思判分" />
  <img src="docs/readme/05-ielts-books.png" width="150" alt="听力按册" />
  <img src="docs/readme/06-stats.png" width="150" alt="统计热力图" />
</p>

---

## 60 秒看懂：三个硬骨头

这不是又一个「番茄钟 Demo」。真正花时间的是下面三件事——它们也定义了这份代码的形状。

**1. 双形态，一套 API：47 个 handler 零改动复用。**
Express 依赖 Node 的 `http/stream/net`，跑不进 WebView。所以没有「重写一套离线版数据层」，而是写了极小的 Express 兼容层
（`server/src/inapp/express-shim.ts`：`Router()`、`:param` 匹配、`req/body/query/params`、`res.json`），
让 `server/src/routes/**` 的 **47 条 handler 一行不改**同时跑在 Node 和手机里；挂载清单只有 `mountApi()` 一处，两端不会漂移。
代价是 WebView 里多了 14 MB 的 PGlite（`wasm` + `data`），收益是**不存在「电脑上能用、手机上少接口」这一类 bug**。

**2. 计时交给时间戳，不交给定时器。**
真机上出现过「倒计时归零后卡在 00:00」「结束没有声音/通知」——根因是把「完成」写成了定时器回调里的动作。
重做成 **`endsAtMs` + `reconcile()` 幂等对账 + `elapsedRealtime()` 单调时钟 + 系统精确闹钟**：
页面关掉、锁屏、改系统时间，回来都能按开始时刻自动结算，且只结算一次。配套 22 项状态机断言。

**3. 1.4 GB 音频不进安装包。**
雅思真题音频不随仓库、也不随 APK 分发：清单里只放样例元数据，按册下载 → 原生解压到私有目录 → staging + rename 原子替换 → 启动对账。
安装包从 **123 MB 降到 61 MB**；72 套真题（剑 4–21 / 18 本）仍全部可判分，答案有三道护栏（齐全性校验、三处一致性、`draft` 永不 scored）。

---

## 架构

两种构建形态，一份业务代码：

```mermaid
flowchart LR
  subgraph W["网页 / 生产（单端口 3000）"]
    W1["React 18 SPA<br/>client/dist"] -->|"fetch /api/*"| W2["Express + TypeScript<br/>server/dist"]
    W2 --> W3[("PGlite<br/>server/data")]
  end
  subgraph A["Android App（VITE_INAPP=true）"]
    A1["同一份页面代码"] --> A2["localTransport<br/>（动态 import）"]
    A2 --> A3["express-shim<br/>47 个 handler 原样复用"]
    A3 --> A4[("PGlite WASM<br/>IndexedDB idb://jiwei")]
  end
```

接缝只有一处——`client/src/api.ts` 的 `ApiTransport`：

```mermaid
flowchart LR
  P["页面组件"] --> S["api.ts · ApiTransport"]
  S -->|"网页构建"| F["fetch → /api/*"]
  S -->|"VITE_INAPP=true"| L["localTransport"]
  L --> M["mountApi()"]
  M --> R["routes/** · 47 handlers"]
  R --> D[("PGlite")]
```

- **编译期开关**：`VITE_INAPP` 是常量，网页构建里整个 App 分支被消掉——网页版不会背上那十几 MB。
- **类型隔离**：客户端不 import 服务端源码（否则 `tsc` 会把整套服务端放进 DOM 环境检查而报错），改用
  `client/src/inapp/backend-contract.d.ts` 手写契约 + `tsconfig paths`，运行时由 vite alias 指向真实实现。
- **Node 桩**：`server/src/inapp/stubs/`（`pg` / `fs` / `fs/promises` / `node:url` / `path` / `dotenv.config`）；
  vite alias **必须是精确正则**（`/^fs$/`），前缀替换会把 `fs/promises` 改坏。
- **App 内与 HTTP 形态的有意差异**：没有 body 大小闸门（导入上限只剩 zod 的 4 MB）、没有 CORS、没有静态资源与 SPA fallback。

## 实测数据（可复现）

完整表格、测量命令与「未测项」见 **[docs/benchmarks.md](docs/benchmarks.md)**。

| 指标 | 值 |
| --- | --- |
| 冷启动首帧（OPPO PDVM00 / Android 11 真机） | **1.30 s**（3 次中位） |
| 服务端启动 → `/api/healthz` 200 | **1.90 s**（含 PGlite 初始化与迁移） |
| 首屏关键资源（gzip） | **102.8 KB** |
| 网页形态 `dist` | 48.67 MB（其中 47.4 MB 是 72 套真题页面图，按需加载） |
| Android APK | **61.36 MB**（`v1.1`） |
| 测试 | **140 例全过**（服务端 130 + App 内后端 10） |
| 类型检查 | 0 error（双端） |
| 手写源码 | 24,863 行 / 137 文件 / 21 个页面 |

---

## 快速开始

```bash
# 开发：server 3000 + client 5173（/api 代理到后端）
npm run dev

# 生产：构建后单端口 3000 同时托管前端与接口
npm run build      # = build:client + build:server
npm start          # = node server/dist/index.js
```

浏览器打开 `http://127.0.0.1:3000`（生产）或 `http://localhost:5173`（开发）。

### 运行形态与安全边界（LAN_MODE）

**默认只在本机可访问**；只有显式开启 `LAN_MODE` 才允许同网段设备访问。这是在「手机跑步需要同一 WiFi」和
「无鉴权、任何能访问端口的设备都能读写全部数据」之间取的最小风险折中。

| 模式 | 设置 | 后端监听 | 适用场景 |
| --- | --- | --- | --- |
| **本机模式（默认）** | 不设 / `false` / `0` | `127.0.0.1:<PORT>` | 日常自用，最安全 |
| **局域网模式** | `LAN_MODE=true` 或 `1` | `0.0.0.0:<PORT>` | 手机在同一 WiFi 下跑步 / 口语录音 |

> ⚠️ 局域网模式下**无鉴权、明文 HTTP**：同网段任何设备都能读写你的全部数据。
> 且 `http://<局域网IP>` 属于非安全上下文，浏览器会禁用定位与麦克风；用 `adb reverse tcp:5173 tcp:5173` 走 localhost 可绕过。
> 本项目按「本机 + 可选局域网」设计，**不面向公网或多人使用**。

---

## 手机 App（Android）

### 两种构建形态

| | 网页版（默认） | App 版（`VITE_INAPP=true`） |
| --- | --- | --- |
| 数据在哪 | 电脑上的 `server/data` | **手机本地**：WebView 内 PGlite → IndexedDB（`idb://jiwei`） |
| 请求怎么走 | HTTP `/api` | **不走网络**：直接交给 WebView 里的 Express 兼容层 |
| 是否需要服务端进程 | 需要 | **不需要**（离线可用） |

### ⚠️ 两种构建共用 `client/dist`

```powershell
npm --prefix client run build                            # 之后 dist = 网页版
$env:VITE_INAPP='true'; npm --prefix client run build    # 之后 dist = App 版
```

打完 APK 要跑网页版或冒烟，**必须重跑不带 `VITE_INAPP` 的那条**，否则 `dist` 还是 App 版。

### 构建 APK

```powershell
# 1) 一次性安装工具链（JDK 21 + Android SDK 36，免管理员，落在 %LOCALAPPDATA%\jiwei-toolchain）
powershell -ExecutionPolicy Bypass -File scripts\install-android-toolchain.ps1 -JdkMajor 21

# 2) 一键出包（App 形态构建 → 自检 wasm → cap sync → 镜像下 Gradle → assembleDebug）
powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1

# 3) 装到手机
$adb = "$env:LOCALAPPDATA\jiwei-toolchain\android-sdk\platform-tools\adb.exe"
& $adb install -r client\android\app\build\outputs\apk\debug\app-debug.apk
```

雅思音频不进安装包，因此 App 必须知道音频来源（`client/.env` 的 `VITE_IELTS_AUDIO_BASE`，或出包时传 `-AudioBase`）；
没配会直接失败，避免出个「装得上、听不了」的包。细节见 [docs/雅思音频分发方案.md](docs/雅思音频分发方案.md) §七。

---

## 测试与 CI

| 资产 | 内容 |
| --- | --- |
| `server/test/` | 12 个 vitest 文件 / **130 例**（`npm --prefix server test` 会连 App 内后端 10 例一起跑，共 **140 例**） |
| `scripts/smoke.ps1` | 生产模式冒烟 14 项，**退出码 = 失败项数**（0 = 全过） |
| `scripts/verify-timer-machine.mts` | 计时状态机 22 项断言（幂等完成 / 暂停 / 改系统时间 / 长休息边界） |
| `.github/workflows/ci.yml` | 门禁：安装 → 双端构建 → 类型检查 → 单测 → 起服务 → 健康检查 → 冒烟 → 收尾 |
| `scripts/ci.sh` | 上述门禁的本地等价脚本，一条命令复现 |

> ⚠️ **双端 rebuild 防坑**：冒烟与 CI 跑的是编译产物。只重建一端会出现**假绿**（后端改了没编译，检查项依然"通过"）
> 或**假红**。所以 CI 与 `ci.sh` 都把 `build:server` → `build:client` 作为强制前置，顺序固定。

```bash
bash scripts/ci.sh                 # 本地复现 CI
powershell -File scripts\smoke.ps1 # 只跑冒烟（会自己起服务、跑完自动停）
```

---

## 我刻意不做的

明确划出不做的范围，比含糊地"以后再说"更诚实：

| 不做 | 原因 |
| --- | --- |
| **iOS** | 需 macOS + 苹果开发者账号；平台差异与可复用部分已列在 [docs/iOS-预案.md](docs/iOS-预案.md) |
| **多用户 / 登录 / 鉴权** | 单机自用定位：数据不出本机。要做公网或多用户，鉴权是前置条件，不在当前范围 |
| **云同步 / 账号体系** | 同上；电脑 ↔ 手机的数据迁移是已知欠账（整库导出/导入已可用） |
| **埋点与上报** | 当前无任何网络上报；代价是计时开始/完成、通知触发、前台服务启动这几类节点出问题只能靠人工回归 |
| **公网 Demo** | 应用无鉴权，公开实例等于公开数据；用截图与真机演示替代 |

## 版权与数据

- 仓库**不含**雅思真题音频与 PDF 原件；`英语雅思听力/` 等素材目录已在 `.gitignore` 中。
- 安装包不内置整册音频，只保留 1–2 册样例元数据；音频由使用者本地导入或按册下载。
- 应用无账号、无服务端上报，习惯/跑步/成绩数据只存在本机（网页形态在 `server/data`，App 形态在应用私有目录）。

## 文档地图

| 文档 | 内容 |
| --- | --- |
| [docs/benchmarks.md](docs/benchmarks.md) | 实测数据表与复现命令 |
| [docs/adr/](docs/adr/) | 架构决策记录：Express 兼容层 / PGlite / 时间戳计时 |
| [docs/优化落地-2026-11-21.md](docs/优化落地-2026-11-21.md) | 计时状态机、精确闹钟、中英双向词典 |
| [docs/全面测试优化落地-2026-11-24.md](docs/全面测试优化落地-2026-11-24.md) | 第四轮真机测试的问题与修复 |
| [docs/答案页普查与题库分层.md](docs/答案页普查与题库分层.md) | 72 套真题的答案护栏 |
| [docs/雅思音频分发方案.md](docs/雅思音频分发方案.md) | 音频按册下载与导入 |
| [docs/UI-方案-融合版.md](docs/UI-方案-融合版.md) | iOS 风格界面规范与验收 |
| [docs/demo-script.md](docs/demo-script.md) | 90 秒演示视频脚本 |
| [docs/interview-qa.md](docs/interview-qa.md) | 关于这个项目的 10 个必答问题 |
| [docs/release-notes-v1.0.0.md](docs/release-notes-v1.0.0.md) | v1.0.0 发布说明 |
| [docs/README.md](docs/README.md) | 全部文档索引 |

## 已知欠账

- iOS 工程与签名（`docs/iOS-预案.md` 已列成本与可复用部分）；
- 跑步实时页在长距离下的分段性能；
- 电脑 ↔ 手机数据迁移；
- 计时 / 通知 / 前台服务四个关键节点的埋点；
- 冷启动「首帧 → 数据就绪」耗时尚未重测并优化（历史记录 7–10 s）。

---

<sub>MIT License（覆盖代码与文档，不含第三方题库/音频）。个人项目，非商业分发；题库与音频版权归原权利人。</sub>
