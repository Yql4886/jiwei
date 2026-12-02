# ADR 0001：在 WebView 里跑 Express 兼容层，而不是重写一套离线数据层

- **状态**：已采纳（2026-10-11 起，2026-12-02 补记）
- **相关代码**：`server/src/inapp/express-shim.ts`、`server/src/inapp/backend.ts`、`client/src/api.ts`
- **相关文档**：`docs/benchmarks.md`、`README.md` 架构一节

## 背景

积微要把网页版变成「手机上离线可用的 App」。网页版的全部业务逻辑在 `server/src/routes/**`：**47 条 handler**，
依赖 Express 的 `req/res`、路由参数、`res.json`，以及 Node 的 `http/stream/net`。

Capacitor 的 WebView 里没有 Node，Express 跑不起来。问题不是「怎么把页面塞进 App」，
而是「这 47 条 handler 怎么办」。

## 选项

| 方案 | 做法 | 成本 | 风险 |
| --- | --- | --- | --- |
| A. 重写数据层 | 另写一套浏览器端 repository（fetch 换成直接调用） | 47 条 handler 全重写，两套逻辑 | 两端必然漂移，线上出现「电脑能、手机不能」 |
| B. 兼容层 | 实现最小 Express 子集，让 47 条 handler 原样跑 | 一个 ~300 行的 shim + Node 桩 | 语义差异（Express 的边界行为）要自己补 |
| C. 本地服务 | App 内起一个真 Node/HTTP 服务 | 需要 Node 移动端运行时 | 体积、权限、启动复杂度都不可控 |

## 决策

选 **B**。写一个只覆盖本项目实际用法的 Express 子集：`Router()`、`router.use`、`:param` 匹配、
`req.user/body/query/params`、`res.json`；用 `server/src/inapp/stubs/` 提供 `pg`、`fs`、`path`、`node:url` 的桩。

配套三条硬约束：

1. **挂载清单唯一**：`server/src/routes/index.ts` 的 `mountApi()` 是唯一来源，两端都调它，从根上杜绝漂移。
2. **传输层单点切换**：`client/src/api.ts` 的 `ApiTransport` 用编译期常量 `VITE_INAPP` 分支；网页构建里 App 分支被完全消掉。
3. **类型不互相污染**：客户端不 import 服务端源码（否则 `tsc` 会把服务端放进 DOM 环境检查而报错），
   用 `backend-contract.d.ts` 手写契约 + `tsconfig paths`，运行时由 vite alias 指向真实实现。

vite alias 必须用精确正则（`/^fs$/`）——前缀替换会把 `fs/promises` 改坏，这是实际踩过的坑。

## 后果

**好的**

- 修一次 bug，两端同时修好；10 例 App 内后端测试覆盖 shim 的语义（查询串、参数、错误码）。
- 网页包体不含服务端：首屏关键资源 gzip **102.8 KB**（见 benchmarks）。
- 新增接口只写一遍，App 端不用记得「同步一份」。

**坏的 / 代价**

- shim 是「够用就好」的子集：中间件顺序、错误处理、`res.send` 的边界行为与真 Express 不完全一致，需要测试兜底。
- App 形态与 HTTP 形态有**有意差异**：没有 body 大小闸门（只剩 zod 的 4 MB）、没有 CORS、没有静态资源与 SPA fallback。
- WebView 端要多背 PGlite 的 ~14 MB（见 ADR 0002）。

## 什么时候该推翻它

- handler 数量涨到需要真正的中间件生态（鉴权链、限流、multipart 大文件）；
- 或者出现 shim 无法表达、只能靠 if (inApp) 分支的场景——那说明接缝选错了位置。

## 证据

- `server/test/inapp.test.ts` 10 例；总计 140 例测试全过（2026-12-02 实测）。
- 同一份 `mountApi()` 被 `server/src/app.ts` 与 `server/src/inapp/backend.ts` 共同调用。
