<div align="center">
  <h1>CyberTab</h1>
  <p>Extensible, local-first glassmorphism browser new tab extension (Manifest V3)</p>
  <p><strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a></p>
</div>

---

## Features

- **Adjustable Frosted-Glass UI**: Switch between `Dark Frost`, `Light Frost`, and `Crystal Clear` glass presets with live blur, card opacity, and accent color controls.
- **Multi-Desktop Workspaces**: Organize icons and widgets across dockable desktop spaces (left, right, top, or bottom edge), collapsible by default setting, sortable via drag-and-drop, scroll-wheel switchable, and resizable in Edit Mode (`[56px, 1/8 screen]`) with hidden scrollbars across all platforms.
- **Right-Click First Workflow**: No cluttering floating corner toolbar — right-click empty canvas space to add widgets, create groups, toggle Edit Mode, enter Clean Screen, switch language (`ZH` / `EN`), or open Settings.
- **Two-Column Settings Drawer**: Clean categorized panel for Theme & Wallpaper (with live preview, local IndexedDB upload/download, Bing Daily Photo), Layout & Grid, Workspace Bar, General & Quick Actions, Backup & Restore, Reset, and About.
- **Zero-Touch Widget Plugin SDK (`WIDGET_API_VERSION = 1`)**: Heterogeneous plugin architecture (`card` & `frameless` surfaces) with automatic discovery (`src/widgets/*/index.ts`), Zod contract validation, fault-tolerant config repair, and per-widget error boundaries.
- **100% Local-First Data Control**: Full JSON & YAML import/export with Zod validation and optional embedded local wallpaper blobs (stored in IndexedDB).
- **Strict Bilingual i18n**: Complete English and Simplified Chinese dictionaries verified by automated tests.
- **Platform-Level Mobile Browser Support**: Responsive 4-column `xs` grid (`< 640px`), automatic bottom dock with a one-tap mobile action menu, horizontal touch-swipe desktop switching, `TouchSensor` drag-and-drop, and `100dvh` + safe-area adapted drawers and modals.

### Built-in Widgets

| Widget | Surface | Description |
| --- | --- | --- |
| `clock` | `card` | Minimal float, telemetry, flip cards, or terminal styles with multi-timezone & independent opacity |
| `search` | `card` | Multi-engine search bar (soft pill, glass bar, or prompt) with quick switching & history |
| `icon-grid` | `frameless` | Launchpad-style draggable icon dock with auto-fetched favicons & colored monogram fallback |
| `icon-folder` | `frameless` | iPad-style stackable icon folder supporting `1×1` preview, expanded grid layouts & release-to-canvas |
| `shortcut` | `frameless` | Standalone customizable desktop shortcut icon with custom text/color, logo lookup & right-click menu |
| `calendar` | `card` | Adaptive monthly calendar grid & today card |
| `weather` | `card` | Live weather & multi-day forecast via Open-Meteo with global city search |
| `news` | `card` | Cached tech feed aggregator (clean list, compact, or magazine cards) |

---

## Tech Stack & Dependency Management

This repository uses **`pnpm`** exclusively (`packageManager` and `engines` are declared in `package.json`, with `pnpm-lock.yaml` and `pnpm-workspace.yaml` committed).

- **Framework**: React 18.3 + TypeScript (`strict: true`) + Vite 6 (Manifest V3)
- **Styling & UI**: Tailwind CSS 3 + Radix UI primitives + `lucide-react` + `framer-motion` + `sonner`
- **Layout & DnD**: `react-grid-layout` + `@dnd-kit/core` + `@dnd-kit/sortable`
- **State, Storage & Validation**: `zustand` + `immer` + `zod` + `js-yaml` + `idb-keyval` + `swr` + `date-fns`

> **Note**: Keep `react` and `react-dom` on `18.3.x` for compatibility with `react-grid-layout` 1.x.

---

## Quick Start

```bash
# 1. Install dependencies (pnpm only)
pnpm install

# 2. Local development server
pnpm dev

# 3. Verify typecheck, unit tests, and production build
pnpm verify
```

### Load in Chrome / Edge

1. Run `pnpm build` to generate `dist/`.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the `dist/` directory.

---

## Creating a New Widget Plugin

CyberTab automatically discovers any plugin placed at `src/widgets/<kebab-id>/index.ts` that exports a `defineWidget(...)` definition as `default` — no manual registration required.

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
  surface: 'card', // or 'frameless'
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

See [AGENTS.md](./AGENTS.md) for the complete SDK contract, MV3 security rules, i18n parity constraints, and persistence/migration guidelines.

---

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Vite dev server |
| `pnpm typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm test` | Run Vitest unit tests |
| `pnpm build` | Build production MV3 bundle into `dist/` |
| `pnpm verify` | Run `typecheck`, `test`, and `build` in sequence |

For Chrome Web Store packaging notes, see [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md).

---

## License

This project is licensed under the [MIT License](./LICENSE).
