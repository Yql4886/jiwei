# 积微 v1.0.1

修 CI：让「仓库不含版权素材」与「测试断言素材齐全」不再互相打架。**无功能变更。**

## 修复

- **`server/test/ielts-data.test.ts`**：页面图断言改为**环境感知**
  - 仓库按版权要求不含 `client/public/ielts-papers/**/*.jpg`（566 张剑桥扫描页）；
    CI 克隆下来没有图，旧断言会报 `缺少 494 张页面图` 而失败。
  - 现在检测首套试卷的页面图是否存在，不存在则显式 `skip` 并打印原因，不再静默通过。
  - `JIWEI_PAPERS_NO_IMAGES=1` 可在本地强制模拟该环境。
  - `paper.json`、答案 1–40 完整性、`draft`/`scored` 护栏仍然全部生效。

## CI

- **恢复生产冒烟步骤**：v1.0.0 时它被 `if: false` 关掉，但那两次运行其实是**单测先失败**，
  冒烟一直处于 `skipped`、从未真正执行，关掉并没有意义。
- 首次全绿：**6 步全过 / 214 s**（run 47329239171），含启动生产服务、健康检查与 14 项冒烟。

## 验证

- 本地：`npm --prefix server test` → 140 例全过；`scripts/smoke.ps1` → 14/14、退出码 0。
- CI：见 [Actions](https://github.com/Yql4886/jiwei/actions/workflows/ci.yml)。
