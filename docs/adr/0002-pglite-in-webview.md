# ADR 0002：用 PGlite（WebView 内的 WASM Postgres），而不是裸 IndexedDB 或 SQLite

- **状态**：已采纳（2026-10-11 起，2026-12-02 补记）
- **相关代码**：`server/src/db.ts`、`client/src/inapp/localTransport.ts`、`server/src/inapp/stubs/`
- **相关文档**：`README.md` 架构一节、`docs/benchmarks.md`

## 背景

手机端要离线存：习惯、打卡、专注会话、跑步轨迹与分段、模考成绩、错题、词表、主题设置。
网页版已经把数据模型写在 Postgres 上（迁移 `001_init` … `005_english`、事务、外键、索引）。

## 选项

| 方案 | 迁移成本 | 能力 | 体积 |
| --- | --- | --- | --- |
| A. 裸 IndexedDB（自写 DAO） | 数据模型整套重写，SQL 全部翻成 KV 操作 | 无事务跨表、无 SQL、无外键 | 0 |
| B. SQLite（WASM） | 要重写 SQL 方言与迁移 | 好 | 中等 |
| C. **PGlite**（Postgres WASM） | **迁移脚本一行不改**，SQL 直接复用 | 事务、索引、JSONB 全都有 | `pglite.wasm` 8.3 MB + `pglite.data` 5 MB |

## 决策

选 **C**。理由不是「喜欢 Postgres」，而是**数据层只有一份**：同一批迁移脚本、同一套 SQL、同一个 `db.ts`，
在电脑上跑真 Postgres/PGlite，在手机上跑 WASM 版。数据落在 IndexedDB（`idb://jiwei`），重启不丢。

## 后果

**好的**

- 迁移、事务、备份导出（整库 JSON）全部两端共用；`checkins` 的按日期幂等、跑步分段写入的事务性都直接成立。
- 换电脑部署可以切外部 PostgreSQL，代码不分叉。

**坏的 / 代价**

- **+14 MB 安装包**，首屏启动多一次 WASM 初始化：实测冷启动首帧 1.30 s，服务端（网页形态）到健康检查 1.90 s。
- **老 WebView 直接打不开**：32 位的 WebView 97 在 `WebAssembly.Memory()` 上分配失败
  （`Array buffer allocation failed`），表现为「本地数据没能启动」。对策是兼容闸门 + 明确提示升级，而不是静默降级。
- PGlite 的 WASM 版**没有崩溃恢复**：同一数据目录被两个进程打开会抛 `RuntimeError: Aborted()`，甚至写坏目录。
  所以启动前必须查端口（`scripts/dev.mjs`）、停止要杀整棵进程树（`scripts/stop-dev.mjs`）。

## 什么时候该推翻它

- 冷启动预算被压到 1 s 以内，而 WASM 初始化成为瓶颈；
- 或者 App 只需要少量 KV 数据（那 PGlite 就是明显的过度设计）。

## 证据

- 真机事实：OPPO PDVM00 原 WebView 97（32 位）失败；升级到官方 WebView 146 后正常（见知识库《OPPO PDVM00 WebView 升级与积微 PGlite 修复》）。
- 网页版 `server/data` 与 App 版 `idb://jiwei` 使用同一套迁移，App 内 10 例测试走真实 PGlite。
- 包体：APK 61.36 MB；网页 `dist` 48.67 MB（其中 47.4 MB 是按需加载的真题页面图）。
