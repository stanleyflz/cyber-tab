<div align="center">
  <h1>CyberTab</h1>
  <p>高可扩展、本地数据完全可控的毛玻璃浏览器新标签页扩展（Manifest V3）</p>
  <p><a href="./README.md">English</a> | <strong>简体中文</strong></p>
</div>

---

## 核心特性

- **可调节毛玻璃视觉**：内置「深色磨砂」「浅色冰霜」「晶透玻璃」三种外观预设，实时调节模糊度、卡片不透明度与主题强调色。
- **多桌面分组导航栏**：支持在屏幕上下左右四个方向停靠，可配置默认展开或收起，支持拖拽排序、滚轮切换桌面，在编辑模式下可自由调整尺寸（最小不小于图标，最大不超过屏幕 1/8），全平台隐藏滚动条。
- **清爽的右键优先交互**：移除右下角常驻浮窗，空白处右键即可添加组件、新建分组、编辑画布、进入清屏、切换中英文以及打开右侧设置抽屉。
- **双栏分类设置抽屉**：左侧分类导航 + 右侧卡片式内容区，涵盖主题与壁纸（实时预览、本地图片上传下载、每日一图）、布局与网格、导航栏、通用与操作、备份与恢复、重置设置与关于。
- **零侵入组件插件规范（`WIDGET_API_VERSION = 1`）**：支持 `card`（卡片）与 `frameless`（无外框）异构形态，`src/widgets/*/index.ts` 自动发现、契约校验、配置逐字段容错修复与单组件崩溃隔离。
- **本地数据完全可控**：支持 YAML / JSON 双向导入导出与 Zod 校验，可选内联本地壁纸（基于 IndexedDB 大文件存储）。
- **严格中英文双语**：内置完整中英文词典，并通过自动化测试强制校验键一致性与零混杂。
- **平台级手机浏览器适配**：`< 640px` 自动切换为 4 列 `xs` 移动网格，导航栏自动下沉为底部 Dock 并内置一键操作菜单，支持左右滑动切换桌面、触控拖拽排序（`TouchSensor`）以及 `100dvh` + 刘海/底部安全区适配。

### 内置组件

| 组件标识 | 形态 | 说明 |
| --- | --- | --- |
| `clock` | `card` | 数字时钟，支持极简悬浮、精致遥测、翻页矩阵与终端风格，兼容多时区与独立透明度 |
| `search` | `card` | 多引擎搜索，支持柔和胶囊、玻璃边框与命令行风格，含快捷切换与最近记录 |
| `icon-grid` | `frameless` | 启动台式可拖动图标栏，自动抓取网站图标并支持彩色首字回退 |
| `icon-folder` | `frameless` | 类 iPad 叠放图标集合，支持 `1×1` 预览、多尺寸展开平铺与一键释放到桌面 |
| `shortcut` | `frameless` | 独立无外框网页图标，支持自定义文字与配色、自动抓取图标及右键快捷编辑 |
| `calendar` | `card` | 自适应月历网格与今日日历牌 |
| `weather` | `card` | 基于 Open-Meteo 的实时天气与多日预报，支持全球城市检索 |
| `news` | `card` | 科技资讯流，支持清晰列表、高密速览与卡片杂志排版及定时缓存 |

---

## 技术栈与依赖管理

本项目统一使用 **`pnpm`** 管理依赖（已在 `package.json` 固定 `packageManager` 与 `engines`，并提交 `pnpm-lock.yaml` 与 `pnpm-workspace.yaml`）。

- **核心框架**：React 18.3 + TypeScript（`strict: true`）+ Vite 6（Manifest V3）
- **界面与动效**：Tailwind CSS 3 + Radix UI + `lucide-react` + `framer-motion` + `sonner`
- **布局与拖拽**：`react-grid-layout` + `@dnd-kit/core` + `@dnd-kit/sortable`
- **状态、存储与校验**：`zustand` + `immer` + `zod` + `js-yaml` + `idb-keyval` + `swr` + `date-fns`

> **提示**：由于 `react-grid-layout` 1.x 依赖限制，请保持 `react` 与 `react-dom` 锁定在 `18.3.x`。

---

## 快速开始

```bash
# 1. 安装依赖（仅使用 pnpm）
pnpm install

# 2. 启动本地开发
pnpm dev

# 3. 执行类型检查、单元测试与生产构建
pnpm verify
```

### 在 Chrome / Edge 中加载扩展

1. 执行 `pnpm build` 生成 `dist/` 目录。
2. 打开 `chrome://extensions`（或 `edge://extensions`）。
3. 开启右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择 `dist/` 目录。

---

## 接入新组件（零侵入插件规范）

只需在 `src/widgets/<kebab-id>/index.ts` 新建目录并使用 `defineWidget(...)` 作为默认导出，平台启动时会自动完成发现、校验、排序与注册，无需修改任何平台文件。

```ts
import { Timer } from 'lucide-react';
import { z } from 'zod';
import { defineWidget } from '@/core/registry';

const PomodoroSchema = z.object({
  minutes: z.number().int().min(1).max(120).default(25),
});

export const pomodoroWidgetDefinition = defineWidget({
  type: 'pomodoro-timer',
  version: '1.0.0',
  order: 60,
  name: 'Pomodoro Timer',
  description: 'Minimal focus timer widget',
  meta: {
    zh: { name: '番茄专注钟', description: '极简专注倒计时组件' },
    en: { name: 'Pomodoro Timer', description: 'Minimal focus timer widget' },
  },
  category: 'productivity',
  icon: Timer,
  surface: 'card', // 或 'frameless'
  defaultSize: { w: 4, h: 2 },
  mobileSize: { w: 4, h: 2 },
  minSize: { w: 2, h: 2 },
  configSchema: PomodoroSchema,
  defaultConfig: { minutes: 25 },
  Component: ({ config, locale }) => (
    <div className="flex h-full items-center justify-center font-mono text-2xl">
      {config.minutes}:00 {locale === 'zh' ? '专注' : 'Focus'}
    </div>
  ),
});

export default pomodoroWidgetDefinition;
```

完整的组件契约、Manifest V3 安全规范、双语约束与状态迁移规则请参阅 [AGENTS.md](./AGENTS.md)。

---

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动 Vite 开发服务器 |
| `pnpm typecheck` | 执行 TypeScript 类型检查（`tsc --noEmit`） |
| `pnpm test` | 运行 Vitest 单元测试 |
| `pnpm build` | 构建 Manifest V3 产物至 `dist/` |
| `pnpm verify` | 依次执行类型检查、测试与构建 |

应用商店上架说明请参阅 [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md)。

---

## 开源协议

本项目基于 [MIT 协议](./LICENSE) 开源。
