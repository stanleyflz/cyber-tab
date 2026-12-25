# CyberTab 任务执行记录（Task Log）

按时间线记录 CyberTab 自仓库初始化至今的关键开发、修复与文档任务，便于回溯与交接。

| Task ID | Date | Branch / Commit | Scope | Key Files | Verification | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CT-001 | 2026-12-25 | `main` (`8813b88`) | 远端仓库初始化与 MIT 许可证基线 | `LICENSE` | GitHub 远端初始化 | Done |
| CT-002 | 2026-12-25 | `main` (`040691b`) | 初始化 CyberTab MV3 扩展骨架、自动发现 Widget SDK、多桌面与毛玻璃双栏设置抽屉、Zustand 深合并持久化修复 | `src/core/registry/`, `src/core/store/useAppStore.ts`, `src/components/settings/canvas/`, `AGENTS.md`, `README.md`, `README.zh-CN.md` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-003 | 2026-12-25 | `main` (`1027a4f`) | 补充 MIT 开源协议文件 | `LICENSE` | Git 状态检查 | Done |
| CT-004 | 2026-12-25 | `main` (`5f22bb8`) | 统一项目命名为 CyberTab 并推送 `origin/main` | `package.json`, `src/manifest.json`, `README*.md`, `src/core/i18n/` | `origin/main` 同步完成 | Done |
| CT-005 | 2026-12-25 | `dev` (`7248857`) | 新增 iPad 风格图标集合（`icon-folder`）、多尺寸图标布局（`1x1`/`2x1`/`1x2`/`2x2`/`4x2`）与画布自由摆放（`compactType={null}`） | `src/widgets/icon-folder/`, `src/widgets/shortcut/ShortcutWidget.tsx`, `src/components/ui/widget-layout-menu.tsx`, `src/components/layout/GridCanvas.tsx` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-006 | 2026-12-25 | `dev` (`394266f`) | 支持弹窗拖拽移动（`[data-dialog-drag-handle]`），精简操作文案并迁移至 hover 提示 | `src/components/ui/dialog.tsx`, `src/components/settings/`, `src/components/layout/` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-007 | 2026-12-25 | `dev` (`15a5a3c`) | 无框图标/集合直接渲染于壁纸，编辑态极简角标 `×`、点击直接编辑、点击空白处退出编辑模式 | `src/core/registry/types.ts`, `src/components/layout/WidgetWrapper.tsx`, `src/components/layout/CanvasContextMenu.tsx`, `src/index.css` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-008 | 2026-12-25 | `dev` (`b919ef2`) | 平台级手机浏览器适配（4 列 `xs` 网格、安全区、`100dvh`、手势切屏、底部 Dock）与 SDK `mobileSize` 规范（Schema v3） | `src/lib/viewport.ts`, `src/types/schema.ts`, `src/core/storage/migration.ts`, `src/components/layout/sidebar/`, `AGENTS.md` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-009 | 2026-12-25 | `dev` (`025dbb9`) | 长按进入编辑模式、拖动图标叠放合并为集合、右键切换必应每日一图索引（Schema v4） | `src/components/layout/WidgetWrapper.tsx`, `src/components/layout/GridCanvas.tsx`, `src/core/store/useAppStore.ts`, `src/types/schema.ts` | `tsc` + `vitest` + `vite build` 通过 | Done |
| CT-010 | 2026-12-25 | `dev` (`b9d0173`) | 升级必应每日一图为 4K UHD（带原图回退），默认行高调整为 `88px` 并初步对齐 `1×1` 图标比例 | `src/components/layout/WallpaperLayer.tsx`, `src/types/schema.ts`, `src/widgets/shortcut/SiteLogo.tsx`, `src/widgets/shortcut/ShortcutWidget.tsx`, `src/widgets/icon-folder/IconFolderWidget.tsx` | `tsc` + `vitest` (20 passed) + `vite build` 通过；零 `.then(` | Done |
| CT-011 | 2026-12-25 | `dev` (pending commit) | 移除顶部编辑模式浮窗实现所见即所得（保留点击空白处与 `Esc` 退出）；收紧桌面端 `1×1` 网格列宽至 `78px` 并动态对齐 RGL 断点防止退化至 `md` 10 列；建立 `docs/agent/` 标准产出体系 | `src/components/layout/GridCanvas.tsx`, `src/components/layout/CanvasContextMenu.tsx`, `src/components/layout/sidebar/sidebarMetrics.ts`, `src/widgets/shortcut/ShortcutWidget.tsx`, `src/widgets/icon-folder/IconFolderWidget.tsx`, `src/core/i18n/zh.ts`, `src/core/i18n/en.ts`, `src/core/__tests__/core.test.ts`, `docs/agent/*`, `AGENTS.md` | `tsc --noEmit` + `vitest run` (21 passed) + `vite build` + zero `.then(` check | Done |
