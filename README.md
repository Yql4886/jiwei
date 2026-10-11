# 积微 jiwei

专注计时 + 习惯追踪 + 跑步记录 + 英语学习（词典 / 模考 / 雅思）的**单机版 Web 应用**。

- **版本**：0.1.0 ｜ **平台**：当前为 Web（移动端优先的响应式 SPA）；**计划打包为手机 App（见下节）**
- **前端**：Vite + React 18 + react-router（路由级 `lazy()`）
- **后端**：Express + TypeScript + zod + **内置 PGlite**（可切外部 PostgreSQL）
- **运行形态**：生产单端口 `3000` 同时托管前端静态资源与 `/api/*`
- **账号体系**：**无登录、无鉴权**，启动时解析唯一本机用户

---

## 打包为手机 App（规划中，未落地）

产品方已明确本项目**要打包为手机软件**。当前仓库里**没有打包脚手架**
（无 `mobile/`、无 `capacitor.config.*`、依赖里没有 capacitor/cordova/electron/tauri），
只有 `.gitignore` 预留了 `mobile/android/…`、`*.apk`、`capacitor.config.json`。

设计侧已把这条件写进方案：**[`docs/UI-方案-iOS风格.md`](docs/UI-方案-iOS风格.md) §12**（含被推翻的旧前提、
逐项设计改动、iOS/Android 原生配置清单、打包后必须重新验收的项）。

**动手前必须先拍板两件事**（细节见该文档 §12.1）：

1. **数据落在哪**：手机只是连 PC 服务端的遥控器（出门即不可用，且需先解决 HTTPS 与无鉴权），
   还是把后端也搬进 App（真正离线可用，但要重写数据层）。这决定了离线策略、错误文案与权限可用性。
2. **部署与鉴权**：测试方案把 `D-12 部署形态` 标为 P0 最高影响项；在 App 长期连着无鉴权端口之前需要结论。


---

## 快速开始

```bash
# 开发（server 3000 + client 5173，前端 /api 代理到后端）
npm run dev

# 生产（先构建，再单端口启动）
npm run build      # = build:client + build:server
npm start          # = node server/dist/index.js
```

浏览器打开 `http://127.0.0.1:3000`（生产）或 `http://localhost:5173`（开发）。

---

## 部署与访问模式（LAN_MODE）

**默认只在本机可访问**；只有显式开启 `LAN_MODE` 后才允许同网段设备访问。这是为了在「手机跑步需要连同一 WiFi」和「无鉴权、任何能访问端口的设备都能读写全部数据」之间取一个最小风险的折中（测试方案 D-12）。

| 模式 | 设置 | 后端监听 | 前端 dev server | 适用场景 |
| --- | --- | --- | --- | --- |
| **本机模式（默认）** | 不设 `LAN_MODE`，或设为 `false` / `0` | `127.0.0.1:<PORT>` | `host: 'localhost'` | 日常自用，最安全 |
| **局域网模式** | `LAN_MODE=true` 或 `LAN_MODE=1` | `0.0.0.0:<PORT>` | `host: true`（监听全网卡） | 手机在同一 WiFi 下跑步 / 口语录音 |

### 开启方式

```bash
# 方式一：临时（当前终端）
LAN_MODE=true npm start                    # Linux / macOS
$env:LAN_MODE='true'; npm start            # Windows PowerShell

# 方式二：写进 server/.env（后端已内置 dotenv，无需额外依赖）
# server/.env
# LAN_MODE=true
```

`server/.env.example` 里已给出带注释的模板；开发模式（`npm run dev`）下前后端读的是**同一个** `LAN_MODE` 环境变量，不需要分别配置。

### 启动日志

```
# 本机模式
积微已启动：仅本机可访问 http://127.0.0.1:3000

# 局域网模式
积微服务已启动：局域网模式，监听 0.0.0.0:3000
  本机访问：http://localhost:3000
  同网段访问：http://<本机IP>:3000
⚠️ 局域网模式已开启：同网段任何设备均可读写全部数据（无鉴权）。请仅在可信网络使用。
```

### ⚠️ 局域网模式的风险

- **无鉴权**：同网段任何设备只要访问到端口，就能读取、修改、删除你的**全部**数据（习惯、打卡、跑步轨迹、模考成绩）。
- **明文传输**：默认 HTTP，不建议在不可信网络（咖啡厅、酒店 WiFi）开启。
- **另外**：`http://<局域网IP>` 属于**非安全上下文**，浏览器会直接禁用**定位（GPS）**与**麦克风录音**。手机跑步要用 GPS 时，除 `LAN_MODE=true` 外还需要 HTTPS，或改用 `adb reverse tcp:5173 tcp:5173` 把手机端口转发到本机（这样手机侧仍是 `localhost`，属安全上下文）。

> 本项目按「本机 + 可选局域网」设计，**不面向公网或多人使用**。若要给他人用，必须另加鉴权，这不是当前范围。

---

## 测试与 CI

| 资产 | 内容 |
| --- | --- |
| `server/test/` | 8 个 vitest 文件 / **44 例**（含 `hardening.test.ts` 的输入与边界加固回归） |
| `scripts/smoke.ps1` | **生产模式冒烟**：14 项检查，**退出码 = 失败项数**（0 = 全过） |
| `.github/workflows/ci.yml` | CI 门禁：安装依赖 → 双端构建 → 类型检查 → 单测 → 启动服务 → 健康检查 → 冒烟 → 收尾 |
| `scripts/ci.sh` | 上述门禁的**本地等价脚本**，一条命令复现 |

### 本地复现 CI

```bash
bash scripts/ci.sh          # Linux / macOS（需要 pwsh）
```
```powershell
# Windows：脚本内部会自动选 powershell/pwsh，用 Git Bash 或 WSL 执行同一条命令
bash scripts/ci.sh
```

只想跑冒烟（服务需已构建）：

```powershell
npm --prefix server run build
npm --prefix client run build
powershell -ExecutionPolicy Bypass -File scripts\smoke.ps1     # 脚本会自己起服务、跑完自动停
```

### ⚠️ 双端 rebuild 防坑（必须记住）

冒烟与 CI 跑的是**编译产物**（`server/dist`、`client/dist`），不是源码：

- **只重建一端** → 冒烟会在旧产物上运行，出现**假绿**（改了服务端却没编译，检查项依然"通过"）或**假红**（前端产物缺失）。
- 因此 `scripts/ci.sh` 与 CI 都把 `npm --prefix server run build` 和 `npm --prefix client run build` 作为**强制前置步骤**，顺序为 **server 先、client 后**。

### CI 必过项 / 可选扩展 / 排查入口

| 类别 | 内容 |
| --- | --- |
| **必过（阻断合并与发版）** | 双端构建成功；`npm run typecheck` 0 error；`npm --prefix server test` 44 例全过；健康检查 30 秒内 200；`scripts/smoke.ps1` 退出码 0（14/14） |
| **可选扩展** | 每日定时（`ci.yml` 里的 `schedule` 注释块）；切换 runner 到 `windows-latest`；接入 Playwright 后跑 WebKit 与移动 viewport 组合（**仓库当前无 Playwright 配置，待确认**） |
| **失败排查入口** | Health 失败看 `.ci/server.log` / `.ci/server.err`；冒烟失败看脚本打印的结果表（Result / Code / Expect / Detail）与退出码；CI 上这两处日志会作为 `ci-logs` artifact 上传 |

---

## 环境差异（待确认）

- 仓库 `engines` 要求 **Node >= 20**；本机开发环境实测 **Node 26.9.0 / npm 11.19.1**。
- CI 默认使用 **Node 22（LTS）**。若要与开发机完全一致，把 `ci.yml` 里的 `node-version` 改成 `26` —— 该版本在 GitHub 托管 runner 上是否已提供**待确认**，未确认前保持 22。
