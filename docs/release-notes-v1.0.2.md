# 积微 v1.0.2

发布流程自动化。**无功能变更。**

## 新增

- **`.github/workflows/release.yml`**：push `v*` tag 即自动创建 GitHub Release，
  发布说明优先取 `docs/release-notes-<tag>.md`，没有就用 GitHub 自动生成的 notes；
  已存在同名 Release 时直接跳过（幂等）。
  也支持 `workflow_dispatch` 手动指定 tag。
- README 徽章链路完整：CI（构建 → 单测 → 冒烟）+ 最新 Release。

## 验证

- CI 与本工作流都会在 push 后各跑一次；本版本的 Release 即由该工作流创建（自举验证）。

## 升级说明

从 v1.0.1 升级无操作，无数据变更。
