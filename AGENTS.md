# AGENTS.md — CyberTab Development & Widget Plugin Guide

This document defines the architecture, engineering rules, dependency policy, and **Widget Plugin SDK contract** for contributors and AI coding agents working in this repository.

---

## 1. Architecture: Platform + Heterogeneous Plugins

CyberTab is a **Manifest V3** Chrome / Edge New Tab extension built around strict separation between:

- **Platform (`src/core/`, `src/components/`, `src/types/`)** — wallpaper engine, frosted-glass theming, multi-desktop workspaces, responsive grid layout (`react-grid-layout`), right-click menu, settings drawers, storage/migration/import-export, i18n, and error isolation.
- **Widgets (`src/widgets/<kebab-id>/`)** — self-contained, heterogeneous plugins discovered automatically via Vite `import.meta.glob('./*/index.ts', { eager: true })`.

```text
src/
├── manifest.json                    # Manifest V3 config
├── main.tsx                         # App bootstrap & widget registration
├── App.tsx                          # Root layout & error boundary
├── types/schema.ts                  # Zod global persisted state schemas
├── core/
│   ├── registry/                    # 【Widget SDK】
│   │   ├── index.ts                 # Public barrel export
│   │   ├── types.ts                 # WIDGET_API_VERSION, WidgetDefinition, props contracts
│   │   ├── defineWidget.ts          # defineWidget(), validateWidgetDefinition(), resolveWidgetMeta()
│   │   └── widgetRegistry.ts        # Runtime registry & fault-tolerant config repair
│   ├── i18n/                        # Strict ZH/EN dictionaries (zh.ts, en.ts, index.ts)
│   ├── storage/                     # chrome.storage.local + IndexedDB, migration, JSON/YAML backup
│   ├── store/useAppStore.ts         # Zustand + Immer + persist (deep Zod merge on hydration)
│   └── __tests__/core.test.ts       # Core infrastructure, i18n parity & SDK tests
├── components/
│   ├── layout/                      # WallpaperLayer, GridCanvas, WidgetWrapper, GroupContainer, sidebar/
│   ├── shared/                      # Platform-shared SiteLogo renderer with LRU icon cache
│   ├── settings/
│   │   ├── WidgetLibraryModal.tsx   # Auto-populated 3-tab library (widgets / quick-sites / custom-icon)
│   │   ├── library/                 # CustomIconPane & QUICK_SITES_CATALOG
│   │   ├── canvas/                  # Global settings drawer (2-column frosted-glass layout)
│   │   └── widget/                  # Per-widget settings modal (separated from canvas settings)
│   └── ui/                          # Radix UI primitives (shadcn/ui style)
├── lib/                             # logoResolver, viewport, theme/glass surface utilities
└── widgets/                         # 【Zero-Touch Auto-Discovered Plugin Hub】
    ├── index.ts                     # Auto-imports & validates ./<id>/index.ts
    ├── clock/
    ├── search/
    ├── icon-grid/
    ├── icon-folder/
    ├── shortcut/
    ├── calendar/
    ├── weather/
    └── news/
```

---

## 2. Dependency & Package Management

- **Package manager**: Use **`pnpm` exclusively** (`packageManager` is pinned in `package.json`). Never commit `package-lock.json` or `yarn.lock`.
- **Lockfile & builds**: Commit `pnpm-lock.yaml` and `pnpm-workspace.yaml` (`allowBuilds.esbuild: true`).
- **Node & pnpm engines**: `node >= 20`, `pnpm >= 9`.
- **React version pin**: Keep `react` and `react-dom` on **`18.3.x`** (do **not** upgrade to React 19 while `react-grid-layout` 1.x depends on `findDOMNode`).
- **Prefer mature packages** over hand-rolling infrastructure:
  - Validation & serialization: `zod`, `js-yaml`
  - Storage: `idb-keyval` (IndexedDB for wallpaper blobs & daily image cache), `chrome.storage.local`
  - State: `zustand` + `immer`
  - UI primitives & icons: `@radix-ui/*`, `lucide-react`, `sonner`
  - Drag & drop / layout: `react-grid-layout`, `@dnd-kit/core`, `@dnd-kit/sortable`
  - Dates / fetching / motion / errors: `date-fns`, `swr`, `framer-motion`, `react-error-boundary`
- **Verification commands**:
  ```bash
  pnpm typecheck   # tsc --noEmit
  pnpm test        # vitest run
  pnpm build       # tsc -b && vite build -> dist/
  pnpm verify      # typecheck + test + build
  ```
  (In offline/restricted environments, `./node_modules/.bin/tsc`, `./node_modules/.bin/vitest`, and `./node_modules/.bin/vite` work directly without network access.)

---

## 3. Widget Plugin SDK Specification (`WIDGET_API_VERSION = 1`)

Any plugin conforming to the SDK contract can be dropped into `src/widgets/<kebab-id>/index.ts` and is **automatically discovered, validated, sorted, and mounted** with zero edits to `src/widgets/index.ts` or platform layout code.

### 3.1 Rules & Required Fields

| Field | Rule |
| --- | --- |
| `type` | Required unique kebab-case ID matching `/^[a-z][a-z0-9-]{1,47}$/` |
| `apiVersion` | Optional integer in `[1, WIDGET_API_VERSION]` (defaults to `1`) |
| `version` | Optional semantic version string (defaults to `'1.0.0'`) |
| `order` | Optional ascending display priority in Widget Library (defaults to `100`) |
| `name`, `description` | Required non-empty fallback strings |
| `meta` | **Recommended for new/community widgets**: `{ zh: { name, description }, en: { name, description } }` so you never have to edit platform i18n files |
| `category` | One of `'time' \| 'search' \| 'navigation' \| 'feed' \| 'productivity' \| 'system'` |
| `icon` | Valid React/Lucide icon component |
| `defaultSize` | `{ w, h }` integers `>= 1` |
| `mobileSize` | Optional `{ w, h }` default size on the 4-column mobile (`xs`) grid (`1 <= w <= 4`, `h >= 1`) |
| `minSize` / `maxSize` | Optional integers `>= 1` with `minSize <= defaultSize <= maxSize` |
| `surface` | `'card'` (default, platform draws frosted glass box) or `'frameless'` (renders directly on wallpaper, e.g. icons/dock) |
| `editChrome` | Optional `'header'` or `'minimal'` (defaults to `'minimal'` for `frameless` — no dashed box, just click-to-edit + corner `×`) |
| `resizable` | Optional boolean (defaults to `true`; set `false` for preset-sized tiles/icons to hide corner resize handle) |
| `supportsCardAppearance` | Defaults to `surface !== 'frameless'` |
| `defaultAppearance` | Optional partial per-widget default opacity/blur/border overrides |
| `configSchema` | Zod schema validating `TConfig` |
| `defaultConfig` | **Must pass `configSchema.safeParse(defaultConfig)`** |
| `Component` | Receives `{ id, config, accentColor, glassMode, locale, viewport, isMobile, isTouch, gridSize, editMode, embedded, updateConfig, resizeWidget }` |
| `ConfigPanel` | Optional settings UI receiving `{ config, locale, onChange }` |

### 3.2 Minimal Zero-Touch Plugin Template

Create `src/widgets/pomodoro-timer/index.ts`:

```ts
import { Timer } from 'lucide-react';
import { z } from 'zod';
import { defineWidget } from '@/core/registry';

export const PomodoroConfigSchema = z.object({
  minutes: z.number().int().min(1).max(120).default(25),
});

export type PomodoroConfig = z.infer<typeof PomodoroConfigSchema>;

export const pomodoroWidgetDefinition = defineWidget<PomodoroConfig>({
  type: 'pomodoro-timer',
  version: '1.0.0',
  order: 60,
  name: 'Pomodoro Timer',
  description: 'Minimal focus timer',
  meta: {
    zh: { name: '番茄专注钟', description: '极简专注倒计时组件' },
    en: { name: 'Pomodoro Timer', description: 'Minimal focus timer' },
  },
  category: 'productivity',
  icon: Timer,
  surface: 'card',
  defaultSize: { w: 4, h: 2 },
  minSize: { w: 2, h: 2 },
  configSchema: PomodoroConfigSchema,
  defaultConfig: { minutes: 25 },
  Component: ({ config, locale }) => (
    <div className="flex h-full items-center justify-center font-mono text-2xl">
      {config.minutes}:00 {locale === 'zh' ? '专注' : 'Focus'}
    </div>
  ),
});

export default pomodoroWidgetDefinition;
```

No other files need to be modified.

### 3.3 Plugin Do's & Don'ts

- **DO** wrap definitions with `defineWidget(...)` and export as `default`.
- **DO** keep all plugin code self-contained inside `src/widgets/<kebab-id>/`.
- **DO** use `meta: { zh, en }` for third-party/new plugins and respect the injected `locale` and `glassMode` props.
- **DO** validate external URLs with `isSafeHttpUrl` from `@/lib/utils` before rendering `<img src>` or `<a href>`.
- **DON'T** mutate global Zustand store state directly from inside a widget; use the injected `updateConfig(partial)` prop.
- **DON'T** force identical box styling across heterogeneous widgets — pick `surface: 'frameless'` when a widget should float directly on the wallpaper.
- **DON'T** use `eval`, `new Function`, inline scripts, or `.then()` Promise chains.

### 3.4 Mobile & Responsive Rules (Mandatory for Built-in & External Widgets)

Every built-in and community widget MUST work cleanly in mobile browsers (`< 640px`, 4-column `xs` grid):

- **Declare `mobileSize`**: Set `mobileSize: { w, h }` with `1 <= w <= 4` (e.g. `{ w: 1, h: 1 }` for icons/folders, `{ w: 4, h: 2 }` for bars/docks).
- **Fluid & overflow-safe layout**: Use `w-full`, `min-w-0`, responsive typography (`sm:` / `md:` steps), and avoid hard-coded pixel widths larger than `280px`.
- **Touch-accessible controls**: Never hide critical actions solely behind mouse `:hover` or right-click; ensure tapping or Edit Mode (`editMode` click-to-open settings + corner `×`) exposes them cleanly.
- **Drag & drop sensors**: When using `@dnd-kit`, pair `PointerSensor` with `TouchSensor({ activationConstraint: { delay: 220, tolerance: 6 } })` so vertical scrolling stays smooth.
- **Respect injected viewport props**: Use `viewport` (`'mobile' | 'tablet' | 'desktop'`), `isMobile`, `isTouch`, and `gridSize` directly instead of duplicating `window.matchMedia` listeners inside widgets.
- **Dynamic viewport & safe areas**: Full-height modals/sheets must use `100dvh` (not `100vh`) and respect `env(safe-area-inset-*)` (`.pb-safe`, `.pt-safe`).

---

## 4. Platform Rules & Conventions

### Manifest V3 & Security
- Strictly use **`async/await`** — avoid `.then()` chains across `src/`.
- No inline `<script>`, no `eval()`, no `new Function()`.
- Keep `permissions` and `host_permissions` in `src/manifest.json` strictly scoped.
- Validate all imported JSON/YAML data, persisted state, and widget configs with **Zod**.

### Strict Bilingual i18n
- `src/core/i18n/zh.ts` and `src/core/i18n/en.ts` must maintain **100% identical key paths** (enforced by Vitest).
- `en.ts` must contain **zero Chinese characters** (`[\u4e00-\u9fff]`).
- `zh.ts` should use natural, pure Chinese copy without stray English technical jargon.

### UI & Styling
- All scrollbars must remain hidden across platforms (`src/index.css` and `ScrollArea`).
- Support all 3 glass modes (`dark-frost`, `light-frost`, `crystal`) and respect `theme.glassBlur` / `theme.cardOpacity`.
- Separate **Canvas Settings** (`src/components/settings/canvas/`) from **Widget Settings** (`src/components/settings/widget/`).
- No bottom-right floating toolbar; global actions live in `CanvasContextMenu.tsx` (right-click) and the dual-column `CanvasSettingsDrawer.tsx`.

### Animation Performance & Cache Budgets
- **GPU-composited animations only**: Prefer `transform` and `opacity` transitions. Never use `transition-all` on full-viewport layers, `backdrop-filter` glass containers, or high-frequency updating elements (e.g., per-second progress bars must use `transform: scaleX(...)`, not `width`).
- **No Backdrop Root traps**: Never animate `opacity < 1` (or `will-change: opacity` / `isolation: isolate`) on an ancestor of `backdrop-filter` glass widgets, or Chromium/WebKit will clip backdrop blur until the animation ends.
- **Reduced motion**: Wrap Framer Motion trees with `<MotionConfig reducedMotion="user">` and provide `@media (prefers-reduced-motion: reduce)` fallbacks for CSS transitions/keyframes.
- **Bounded caches & object URLs**:
  - Every module-level `Map`/`Set` cache (e.g., `SiteLogo` resolved icon cache) MUST enforce an explicit upper bound with LRU/FIFO eviction (`<= 256` entries).
  - IndexedDB metadata caches (e.g., Bing daily wallpaper cache) MUST prune stale entries on write (`<= 24` records).
  - Local wallpaper blobs MUST enforce a size cap (`<= 12 MB`) and prune orphaned `wallpaper-blob:*` keys on replacement.
  - Every `URL.createObjectURL(...)` call MUST be paired with `URL.revokeObjectURL(...)` once no active or transitioning element references it.

### Zustand Persistence & Schema Migration
- Always bump `CURRENT_SCHEMA_VERSION` in `src/types/schema.ts` when adding or changing persisted fields.
- Keep the custom `merge` handler in `src/core/store/useAppStore.ts` calling `migratePersistedState()` so legacy browser storage never crashes on upgrade.
- Never call `structuredClone()` on Immer draft proxies inside store reducers; use plain cloning helpers (`clonePlain`).

---

## 5. Agent Engineering Artifacts & Workflow

Starting with `CT-011`, all AI agents contributing features, bugfixes, or refactors maintain standardized engineering documentation under [`docs/agent/`](./docs/agent/README.md):

- **[`docs/agent/README.md`](./docs/agent/README.md)** — deliverable standards, mandatory verification gate (`tsc --noEmit` + `vitest run` + `vite build` + zero `.then(` check), and branch discipline (`dev` vs `main`).
- **[`docs/agent/TASK_LOG.md`](./docs/agent/TASK_LOG.md)** — chronological execution ledger (Task ID, Date, Branch/Commit, Scope, Key Files, Verification, Status). Append an entry after **every** completed feature, bugfix, or refactor task.
- **[`docs/agent/ARCHITECTURE.md`](./docs/agent/ARCHITECTURE.md)** — concise Architecture Decision Records (ADRs). Update whenever platform boundaries, grid geometry, Widget SDK contracts, or persisted schemas change.
