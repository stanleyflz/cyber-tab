# CyberTab Agent 工程规范与标准产出

本目录（`docs/agent/`）用于沉淀 CyberTab 在 AI Agent 协同研发过程中的标准工程产出、任务执行记录与架构决策（ADR），确保每一次迭代可追溯、可验证、可交接。

---

## 1. 目录职责与标准产出

| 文档 | 职责 | 更新时机 |
| --- | --- | --- |
| [README.md](./README.md) | Agent 产出标准、验证门禁、分支纪律与协作流程 | 工程规范变更时 |
| [TASK_LOG.md](./TASK_LOG.md) | 按时间倒序/正序维护的任务执行台账（含提交哈希、变更范围、关键文件、验证结果与状态） | **每次**功能开发、Bug 修复或重构任务完成后 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 架构决策记录（ADR），固化跨模块边界、布局几何、交互模型与持久化约定 | 涉及架构、SDK 契约、网格算法或 Schema 变更时 |

> 如遇大型多阶段任务，可在 `docs/agent/` 下按需新增单次任务报告（如 `tasks/YYYY-MM-DD-<slug>.md`），并在 `TASK_LOG.md` 中链接引用。

---

## 2. 强制验证门禁（Verification Gate）

在宣称任何任务完成并提交前，**必须**通过以下全部检查：

```bash
# 1. 类型检查 + 单元测试（含 i18n 双语对齐、SDK 契约、迁移与布局几何）+ 生产构建
./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/vitest run && ./node_modules/.bin/vite build
# 或联网/完整环境下使用 pnpm verify

# 2. Manifest V3 代码规范：禁止 .then() Promise 链
grep -rn "\.then(" src/ || true
```

检查清单：
- [ ] `tsc --noEmit` 零错误
- [ ] `vitest run` 全部通过（`zh.ts` 与 `en.ts` 键路径 100% 一致，`en.ts` 零中文字符）
- [ ] `vite build` 正常生成 `dist/`
- [ ] `src/` 中零 `.then(` 链、零 `eval` / `new Function` / 内联脚本
- [ ] `TASK_LOG.md` 已追加本次任务记录；涉及架构或契约变更已更新 `ARCHITECTURE.md`
- [ ] 移动端（`< 640px`, 4 列 `xs` 网格）与桌面端（`>= 1200px`, 12 列 `lg` 网格）均无回归

---

## 3. 分支与提交纪律

- **主分支 `main`**：仅保留已确认稳定并可发布的版本；未收到用户明确指令前，Agent **不得**擅自合并到 `main` 或执行 `git push`。
- **开发分支 `dev`**：所有日常迭代、Bug 修复与试验性功能均在 `dev`（或基于 `dev` 拉出的特性分支）上提交。
- **提交信息规范**：采用 Conventional Commits 前缀（`feat:` / `fix:` / `chore:` / `docs:` / `refactor:` / `test:`），保持原子提交、工作区干净。

---

## 4. 任务记录模板（用于 `TASK_LOG.md`）

新增记录时沿用如下字段：

| 字段 | 说明 |
| --- | --- |
| Task ID | `CT-001` 递增编号 |
| Date | `YYYY-MM-DD` |
| Branch / Commit | 所在分支与提交短哈希 |
| Scope | 变更摘要（Bugfix / Feature / Docs / Refactor） |
| Key Files | 主要新增或修改文件 |
| Verification | 执行的命令与关键结果 |
| Status | `Done` / `In Progress` / `Blocked` |
