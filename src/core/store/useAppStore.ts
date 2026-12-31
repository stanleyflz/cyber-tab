import { nanoid } from 'nanoid';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { widgetRegistry } from '@/core/registry/widgetRegistry';
import { migratePersistedState, repairStateIntegrity } from '@/core/storage/migration';
import {
  adaptiveStateStorage,
  hasChromeStorageLocal,
  readSyncPersistedStateRaw,
} from '@/core/storage/storageAdapter';
import {
  type AppPersistedState,
  type BreakpointKey,
  type BreakpointsLayout,
  CURRENT_SCHEMA_VERSION,
  type DesktopIconName,
  type DesktopSpace,
  type GridItemLayout,
  type Locale,
  type SidebarConfig,
  type ThemeConfig,
  type WallpaperConfig,
  type WidgetAppearance,
  type WidgetInstance,
} from '@/types/schema';

const DEFAULT_WIDGET_APPEARANCE: WidgetAppearance = {
  opacity: null,
  blurPx: null,
  accentColor: 'inherit',
  showBorder: true,
  blurMode: 'md',
};

function makeIconItem(
  id: string,
  name: string,
  url: string,
  bgColor: string,
) {
  return {
    id,
    name,
    url,
    iconMode: 'auto' as const,
    customIconUrl: '',
    bgColor,
    tintLogoBackground: false,
  };
}

function createHomeDesktop(): DesktopSpace {
  const mainClockId = 'clock-primary';
  const searchId = 'search-core';
  const iconGridId = 'icon-grid-main';
  const newsId = 'news-stream';
  const worldGroupId = 'group-world';
  const tokyoClockId = 'clock-tokyo';

  return {
    id: 'desktop-home',
    name: '主页',
    presetKey: 'home',
    icon: 'home',
    widgets: {
      [mainClockId]: {
        id: mainClockId,
        type: 'clock',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: 0, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          use24Hour: true,
          showSeconds: false,
          showDate: true,
          timezone: 'local',
          showDayProgress: false,
          label: '',
          themePreset: 'minimal-glass',
        },
      },
      [searchId]: {
        id: searchId,
        type: 'search',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: 0, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          defaultEngineId: 'google',
          openInNewTab: false,
          showQuickPills: true,
          saveRecentSearches: true,
          recentSearches: [],
          customEngineName: '',
          customEngineUrl: '',
          themePreset: 'minimal-pill',
        },
      },
      [iconGridId]: {
        id: iconGridId,
        type: 'icon-grid',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: null, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          iconSize: 'md',
          iconShape: 'squircle',
          iconOpacity: 92,
          showDockGlass: true,
          dockOpacity: 32,
          showTitles: true,
          showAddButton: true,
          openInNewTab: false,
          items: [
            makeIconItem('icon-github', 'GitHub', 'https://github.com', '#334155'),
            makeIconItem('icon-mdn', 'MDN', 'https://developer.mozilla.org', '#6366f1'),
            makeIconItem('icon-bilibili', 'Bilibili', 'https://www.bilibili.com', '#ec4899'),
            makeIconItem('icon-youtube', 'YouTube', 'https://www.youtube.com', '#f43f5e'),
            makeIconItem('icon-notion', 'Notion', 'https://www.notion.so', '#475569'),
            makeIconItem('icon-chatgpt', 'ChatGPT', 'https://chatgpt.com', '#10b981'),
          ],
        },
      },
      [newsId]: {
        id: newsId,
        type: 'news',
        parentGroupId: null,
        appearance: { ...DEFAULT_WIDGET_APPEARANCE },
        config: {
          source: 'hackernews',
          limit: 12,
          refreshIntervalMin: 30,
          openInNewTab: true,
          themePreset: 'cyber-stream',
        },
      },
      [tokyoClockId]: {
        id: tokyoClockId,
        type: 'clock',
        parentGroupId: worldGroupId,
        appearance: { opacity: 32, blurPx: null, accentColor: 'inherit', showBorder: true, blurMode: 'md' },
        config: {
          use24Hour: true,
          showSeconds: false,
          showDate: true,
          timezone: 'Asia/Tokyo',
          showDayProgress: false,
          label: '',
          themePreset: 'minimal-glass',
        },
      },
    },
    groups: {
      [worldGroupId]: {
        id: worldGroupId,
        title: '世界时钟',
        collapsed: false,
        expandedHeight: 5,
        columns: 1,
        widgetIds: [tokyoClockId],
      },
    },
    layouts: {
      lg: [
        { i: mainClockId, x: 3, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: searchId, x: 2, y: 3, w: 8, h: 2, minW: 4, minH: 2 },
        { i: iconGridId, x: 2, y: 5, w: 8, h: 2, minW: 3, minH: 2 },
        { i: newsId, x: 1, y: 7, w: 7, h: 5, minW: 4, minH: 3 },
        { i: worldGroupId, x: 8, y: 7, w: 3, h: 5, minW: 3, minH: 2 },
      ],
      md: [
        { i: mainClockId, x: 2, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: searchId, x: 1, y: 3, w: 8, h: 2, minW: 4, minH: 2 },
        { i: iconGridId, x: 1, y: 5, w: 8, h: 2, minW: 3, minH: 2 },
        { i: newsId, x: 0, y: 7, w: 6, h: 5, minW: 4, minH: 3 },
        { i: worldGroupId, x: 6, y: 7, w: 4, h: 5, minW: 3, minH: 2 },
      ],
      sm: [
        { i: mainClockId, x: 0, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: searchId, x: 0, y: 3, w: 6, h: 2, minW: 3, minH: 2 },
        { i: iconGridId, x: 0, y: 5, w: 6, h: 3, minW: 3, minH: 2 },
        { i: newsId, x: 0, y: 8, w: 6, h: 5, minW: 3, minH: 3 },
        { i: worldGroupId, x: 0, y: 13, w: 6, h: 4, minW: 3, minH: 2 },
      ],
      xs: [
        { i: mainClockId, x: 0, y: 0, w: 4, h: 3, minW: 2, minH: 2 },
        { i: searchId, x: 0, y: 3, w: 4, h: 2, minW: 2, minH: 2 },
        { i: iconGridId, x: 0, y: 5, w: 4, h: 3, minW: 2, minH: 2 },
        { i: newsId, x: 0, y: 8, w: 4, h: 5, minW: 2, minH: 3 },
        { i: worldGroupId, x: 0, y: 13, w: 4, h: 4, minW: 2, minH: 2 },
      ],
    },
  };
}

function createDevDesktop(): DesktopSpace {
  const iconsId = 'dev-icons';
  const newsId = 'dev-trending';

  return {
    id: 'desktop-dev',
    name: '编程',
    presetKey: 'dev',
    icon: 'code',
    widgets: {
      [iconsId]: {
        id: iconsId,
        type: 'icon-grid',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: null, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          iconSize: 'md',
          iconShape: 'squircle',
          iconOpacity: 94,
          showDockGlass: true,
          dockOpacity: 32,
          showTitles: true,
          showAddButton: true,
          openInNewTab: false,
          items: [
            makeIconItem('dev-gh', 'GitHub', 'https://github.com', '#334155'),
            makeIconItem('dev-so', 'StackOverflow', 'https://stackoverflow.com', '#f59e0b'),
            makeIconItem('dev-mdn', 'MDN', 'https://developer.mozilla.org', '#6366f1'),
            makeIconItem('dev-vercel', 'Vercel', 'https://vercel.com', '#1e293b'),
            makeIconItem('dev-docker', 'Docker', 'https://hub.docker.com', '#0ea5e9'),
            makeIconItem('dev-npm', 'npm', 'https://www.npmjs.com', '#f43f5e'),
            makeIconItem('dev-ts', 'TypeScript', 'https://www.typescriptlang.org', '#38bdf8'),
            makeIconItem('dev-tw', 'Tailwind', 'https://tailwindcss.com', '#14b8a6'),
          ],
        },
      },
      [newsId]: {
        id: newsId,
        type: 'news',
        parentGroupId: null,
        appearance: { ...DEFAULT_WIDGET_APPEARANCE },
        config: {
          source: 'github',
          limit: 12,
          refreshIntervalMin: 30,
          openInNewTab: true,
          themePreset: 'magazine-cards',
        },
      },
    },
    groups: {},
    layouts: {
      lg: [
        { i: iconsId, x: 1, y: 1, w: 10, h: 3, minW: 3, minH: 2 },
        { i: newsId, x: 1, y: 4, w: 10, h: 6, minW: 4, minH: 3 },
      ],
      md: [
        { i: iconsId, x: 0, y: 1, w: 10, h: 3, minW: 3, minH: 2 },
        { i: newsId, x: 0, y: 4, w: 10, h: 6, minW: 4, minH: 3 },
      ],
      sm: [
        { i: iconsId, x: 0, y: 0, w: 6, h: 4, minW: 3, minH: 2 },
        { i: newsId, x: 0, y: 4, w: 6, h: 6, minW: 3, minH: 3 },
      ],
      xs: [
        { i: iconsId, x: 0, y: 0, w: 4, h: 4, minW: 2, minH: 2 },
        { i: newsId, x: 0, y: 4, w: 4, h: 6, minW: 2, minH: 3 },
      ],
    },
  };
}

function createAiDesktop(): DesktopSpace {
  const searchId = 'ai-search';
  const iconsId = 'ai-icons';

  return {
    id: 'desktop-ai',
    name: '智能',
    presetKey: 'ai',
    icon: 'sparkles',
    widgets: {
      [searchId]: {
        id: searchId,
        type: 'search',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: 0, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          defaultEngineId: 'perplexity',
          openInNewTab: false,
          showQuickPills: true,
          saveRecentSearches: true,
          recentSearches: [],
          customEngineName: '',
          customEngineUrl: '',
          themePreset: 'minimal-pill',
        },
      },
      [iconsId]: {
        id: iconsId,
        type: 'icon-grid',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: null, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          iconSize: 'lg',
          iconShape: 'squircle',
          iconOpacity: 94,
          showDockGlass: true,
          dockOpacity: 30,
          showTitles: true,
          showAddButton: true,
          openInNewTab: false,
          items: [
            makeIconItem('ai-gpt', 'ChatGPT', 'https://chatgpt.com', '#10b981'),
            makeIconItem('ai-claude', 'Claude', 'https://claude.ai', '#f59e0b'),
            makeIconItem('ai-gemini', 'Gemini', 'https://gemini.google.com', '#6366f1'),
            makeIconItem('ai-pplx', 'Perplexity', 'https://www.perplexity.ai', '#0ea5e9'),
            makeIconItem('ai-hf', 'HuggingFace', 'https://huggingface.co', '#fbbf24'),
            makeIconItem('ai-mj', 'Midjourney', 'https://www.midjourney.com', '#8b5cf6'),
          ],
        },
      },
    },
    groups: {},
    layouts: {
      lg: [
        { i: searchId, x: 2, y: 2, w: 8, h: 2, minW: 4, minH: 2 },
        { i: iconsId, x: 2, y: 4, w: 8, h: 3, minW: 3, minH: 2 },
      ],
      md: [
        { i: searchId, x: 1, y: 2, w: 8, h: 2, minW: 4, minH: 2 },
        { i: iconsId, x: 1, y: 4, w: 8, h: 3, minW: 3, minH: 2 },
      ],
      sm: [
        { i: searchId, x: 0, y: 1, w: 6, h: 2, minW: 3, minH: 2 },
        { i: iconsId, x: 0, y: 3, w: 6, h: 4, minW: 3, minH: 2 },
      ],
      xs: [
        { i: searchId, x: 0, y: 0, w: 4, h: 2, minW: 2, minH: 2 },
        { i: iconsId, x: 0, y: 2, w: 4, h: 4, minW: 2, minH: 2 },
      ],
    },
  };
}

function createFunDesktop(): DesktopSpace {
  const clockId = 'fun-clock';
  const iconsId = 'fun-icons';

  return {
    id: 'desktop-fun',
    name: '休闲',
    presetKey: 'fun',
    icon: 'gamepad',
    widgets: {
      [clockId]: {
        id: clockId,
        type: 'clock',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: 0, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          use24Hour: true,
          showSeconds: false,
          showDate: true,
          timezone: 'local',
          showDayProgress: false,
          label: '',
          themePreset: 'minimal-glass',
        },
      },
      [iconsId]: {
        id: iconsId,
        type: 'icon-grid',
        parentGroupId: null,
        appearance: { opacity: 0, blurPx: null, accentColor: 'inherit', showBorder: false, blurMode: 'none' },
        config: {
          iconSize: 'lg',
          iconShape: 'circle',
          iconOpacity: 94,
          showDockGlass: true,
          dockOpacity: 28,
          showTitles: true,
          showAddButton: true,
          openInNewTab: false,
          items: [
            makeIconItem('fun-bili', 'Bilibili', 'https://www.bilibili.com', '#ec4899'),
            makeIconItem('fun-yt', 'YouTube', 'https://www.youtube.com', '#f43f5e'),
            makeIconItem('fun-spotify', 'Spotify', 'https://open.spotify.com', '#10b981'),
            makeIconItem('fun-steam', 'Steam', 'https://store.steampowered.com', '#334155'),
            makeIconItem('fun-reddit', 'Reddit', 'https://www.reddit.com', '#f59e0b'),
            makeIconItem('fun-twitch', 'Twitch', 'https://www.twitch.tv', '#8b5cf6'),
          ],
        },
      },
    },
    groups: {},
    layouts: {
      lg: [
        { i: clockId, x: 3, y: 1, w: 6, h: 3, minW: 3, minH: 2 },
        { i: iconsId, x: 2, y: 4, w: 8, h: 3, minW: 3, minH: 2 },
      ],
      md: [
        { i: clockId, x: 2, y: 1, w: 6, h: 3, minW: 3, minH: 2 },
        { i: iconsId, x: 1, y: 4, w: 8, h: 3, minW: 3, minH: 2 },
      ],
      sm: [
        { i: clockId, x: 0, y: 1, w: 6, h: 3, minW: 3, minH: 2 },
        { i: iconsId, x: 0, y: 4, w: 6, h: 4, minW: 3, minH: 2 },
      ],
      xs: [
        { i: clockId, x: 0, y: 0, w: 4, h: 3, minW: 2, minH: 2 },
        { i: iconsId, x: 0, y: 3, w: 4, h: 4, minW: 2, minH: 2 },
      ],
    },
  };
}

export function createDefaultDesktopState(): AppPersistedState {
  const home = createHomeDesktop();
  const desktops = [home, createDevDesktop(), createAiDesktop(), createFunDesktop()];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    locale: 'zh',
    wallpaper: {
      mode: 'gradient',
      presetGradient: 'cyber-abyss',
      solidColor: '#0f172a',
      remoteUrl: '',
      localBlobKey: null,
      blur: 0,
      dimmer: 18,
      showCyberGrid: false,
      dailyIndex: 0,
    },
    theme: {
      glassMode: 'dark-frost',
      glassBlur: 18,
      accentColor: 'sky',
      cardOpacity: 44,
      gridCols: 12,
      rowHeight: 88,
      gap: 16,
      swipeSwitchDesktop: true,
      desktopSwitchEffect: 'slide',
      sidebar: {
        position: 'left',
        defaultExpanded: true,
        widthPx: 72,
      },
    },
    widgets: structuredClone(home.widgets),
    groups: structuredClone(home.groups),
    layouts: structuredClone(home.layouts),
    desktops,
    activeDesktopId: home.id,
  };
}

interface AppUIState {
  editMode: boolean;
  cleanScreen: boolean;
  sidebarExpanded: boolean;
  desktopTransitionDir: 1 | -1;
  activeWidgetSettingsId: string | null;
  canvasSettingsOpen: boolean;
  libraryOpen: boolean;
  libraryTargetGroupId: string | null;
  hydrated: boolean;
}

interface AppActions {
  setHydrated: (value: boolean) => void;
  toggleEditMode: () => void;
  setEditMode: (value: boolean) => void;
  toggleCleanScreen: () => void;
  setCleanScreen: (value: boolean) => void;
  toggleSidebarExpanded: () => void;
  setSidebarExpanded: (expanded: boolean) => void;
  openWidgetSettings: (widgetId: string) => void;
  closeWidgetSettings: () => void;
  setCanvasSettingsOpen: (open: boolean) => void;
  openWidgetLibrary: (targetGroupId?: string | null) => void;
  closeWidgetLibrary: () => void;

  setLocale: (locale: Locale) => void;
  updateWallpaper: (partial: Partial<WallpaperConfig>) => void;
  cycleDailyWallpaper: (step?: 1 | -1) => void;
  updateTheme: (partial: Partial<ThemeConfig>) => void;
  updateSidebar: (partial: Partial<SidebarConfig>) => void;

  switchDesktop: (desktopId: string) => void;
  stepDesktop: (delta: 1 | -1) => void;
  addDesktop: (name: string, icon: DesktopIconName) => string;
  updateDesktop: (desktopId: string, patch: { name?: string; icon?: DesktopIconName }) => void;
  deleteDesktop: (desktopId: string) => void;
  reorderDesktops: (orderedIds: string[]) => void;

  addWidget: (
    type: string,
    targetGroupId?: string | null,
    options?: { config?: Record<string, unknown>; targetDesktopId?: string | null },
  ) => string | null;
  updateWidgetConfig: (widgetId: string, config: Record<string, unknown>) => void;
  patchWidgetConfig: (widgetId: string, partial: Record<string, unknown>) => void;
  updateWidgetAppearance: (widgetId: string, appearance: WidgetAppearance) => void;
  updateWidgetTitle: (widgetId: string, title: string) => void;
  removeWidget: (widgetId: string) => void;

  moveWidgetToGroup: (widgetId: string, groupId: string) => void;
  extractWidgetFromGroup: (widgetId: string) => void;
  reorderGroupWidget: (groupId: string, widgetId: string, direction: 'prev' | 'next') => void;
  mergeWidgetsIntoFolder: (
    sourceId: string,
    targetId: string,
    defaultFolderTitle?: string,
  ) => 'created' | 'added' | null;
  /** Release every icon of an icon-folder back onto the canvas as standalone shortcuts. */
  releaseFolder: (folderId: string) => number;

  addGroup: (title?: string) => string;
  renameGroup: (groupId: string, title: string) => void;
  setGroupColumns: (groupId: string, columns: number) => void;
  toggleGroupCollapse: (groupId: string) => void;
  removeGroup: (groupId: string, mode: 'ungroup' | 'delete-children') => void;

  updateLayouts: (allLayouts: Partial<Record<BreakpointKey, GridItemLayout[]>>) => void;
  resizeWidget: (widgetId: string, w: number, h: number) => void;

  getPersistedSnapshot: () => AppPersistedState;
  applyImportedState: (nextState: AppPersistedState) => void;
  resetToDefault: () => void;
}

export type AppStore = AppPersistedState & AppUIState & AppActions;

function findBottomY(items: GridItemLayout[]): number {
  let maxY = 0;
  for (const item of items) {
    maxY = Math.max(maxY, item.y + item.h);
  }
  return maxY;
}

function findFreeRectSlot(
  items: GridItemLayout[],
  cols: number,
  w: number,
  h: number,
): { x: number; y: number } {
  const occupied = new Set<string>();
  for (const item of items) {
    markOccupied(occupied, item);
  }
  const bottomY = findBottomY(items);
  const maxX = Math.max(0, cols - w);
  for (let y = 0; y <= bottomY + 1; y += 1) {
    for (let x = 0; x <= maxX; x += 1) {
      let fits = true;
      for (let dy = 0; dy < h && fits; dy += 1) {
        for (let dx = 0; dx < w; dx += 1) {
          if (occupied.has(`${x + dx}:${y + dy}`)) {
            fits = false;
            break;
          }
        }
      }
      if (fits) {
        return { x, y };
      }
    }
  }
  return { x: 0, y: bottomY };
}

function appendToLayouts(
  layouts: BreakpointsLayout,
  id: string,
  size: { w: number; h: number },
  minSize: { w: number; h: number },
  gridCols: number,
  maxSize?: { w: number; h: number },
  mobileSize?: { w: number; h: number },
): void {
  const specs: Array<{ bp: BreakpointKey; cols: number }> = [
    { bp: 'lg', cols: gridCols },
    { bp: 'md', cols: Math.min(10, gridCols) },
    { bp: 'sm', cols: Math.min(6, gridCols) },
    { bp: 'xs', cols: 4 },
  ];

  for (const { bp, cols } of specs) {
    const targetSize = bp === 'xs' && mobileSize ? mobileSize : size;
    const w = Math.min(targetSize.w, cols);
    const h = targetSize.h;
    const minW = bp === 'xs' ? Math.min(w, minSize.w, cols) : Math.min(minSize.w, cols);
    const maxW = maxSize ? Math.min(maxSize.w, cols) : undefined;
    const slot = findFreeRectSlot(layouts[bp], cols, w, h);
    layouts[bp].push({
      i: id,
      x: slot.x,
      y: slot.y,
      w,
      h,
      minW,
      minH: minSize.h,
      maxW,
      maxH: maxSize?.h,
    });
  }
}

function removeFromLayouts(layouts: BreakpointsLayout, id: string): void {
  layouts.lg = layouts.lg.filter((item) => item.i !== id);
  layouts.md = layouts.md.filter((item) => item.i !== id);
  layouts.sm = layouts.sm.filter((item) => item.i !== id);
  layouts.xs = layouts.xs.filter((item) => item.i !== id);
}

/**
 * Finds the first free 1x1 cell scanning row-major starting from `startY`.
 */
function findFreeUnitCell(
  occupied: Set<string>,
  cols: number,
  startY: number,
): { x: number; y: number } {
  for (let y = Math.max(0, startY); y < startY + 500; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!occupied.has(`${x}:${y}`)) return { x, y };
    }
  }
  return { x: 0, y: startY + 500 };
}

function markOccupied(occupied: Set<string>, item: { x: number; y: number; w: number; h: number }) {
  for (let dy = 0; dy < item.h; dy += 1) {
    for (let dx = 0; dx < item.w; dx += 1) {
      occupied.add(`${item.x + dx}:${item.y + dy}`);
    }
  }
}

function clonePlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function syncActiveDesktop(state: AppPersistedState): void {
  const active = state.desktops.find((d) => d.id === state.activeDesktopId);
  if (active) {
    active.widgets = clonePlain(state.widgets);
    active.groups = clonePlain(state.groups);
    active.layouts = clonePlain(state.layouts);
  }
}

function loadDesktopIntoRoot(state: AppPersistedState, desktop: DesktopSpace): void {
  state.activeDesktopId = desktop.id;
  state.widgets = clonePlain(desktop.widgets);
  state.groups = clonePlain(desktop.groups);
  state.layouts = clonePlain(desktop.layouts);
}

export const PERSIST_STORAGE_KEY = 'cybertab-state-v1';

interface InitialBootPayload {
  state: AppPersistedState;
  rawPersistedSnapshot: string | null;
  hasSyncSnapshot: boolean;
}

export function resolveInitialBootDesktopState(
  rawOverride?: string | null,
): InitialBootPayload {
  const raw = rawOverride !== undefined ? rawOverride : readSyncPersistedStateRaw(PERSIST_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { state?: unknown; version?: unknown };
      const payload =
        parsed && typeof parsed === 'object' && 'state' in parsed ? parsed.state : parsed;
      const version =
        parsed && typeof parsed === 'object' && typeof parsed.version === 'number'
          ? parsed.version
          : CURRENT_SCHEMA_VERSION;
      if (payload && typeof payload === 'object') {
        return {
          state: migratePersistedState(payload, version),
          rawPersistedSnapshot: JSON.stringify(payload),
          hasSyncSnapshot: true,
        };
      }
    } catch {
      // Corrupted snapshot falls back cleanly to defaults / chrome.storage.local rehydration
    }
  }
  return {
    state: createDefaultDesktopState(),
    rawPersistedSnapshot: null,
    hasSyncSnapshot: false,
  };
}

let bootPayload = resolveInitialBootDesktopState();
const initialDesktop = bootPayload.state;

export const useAppStore = create<AppStore>()(
  persist(
    immer((set, get) => ({
      ...initialDesktop,
      editMode: false,
      cleanScreen: false,
      sidebarExpanded: initialDesktop.theme.sidebar.defaultExpanded,
      desktopTransitionDir: 1,
      activeWidgetSettingsId: null,
      canvasSettingsOpen: false,
      libraryOpen: false,
      libraryTargetGroupId: null,
      hydrated: bootPayload.hasSyncSnapshot || !hasChromeStorageLocal(),

      setHydrated: (value) =>
        set((state) => {
          state.hydrated = value;
        }),

      toggleEditMode: () =>
        set((state) => {
          const next = !state.editMode;
          state.editMode = next;
          if (next) state.cleanScreen = false;
        }),

      setEditMode: (value) =>
        set((state) => {
          state.editMode = value;
          if (value) state.cleanScreen = false;
        }),

      toggleCleanScreen: () =>
        set((state) => {
          const next = !state.cleanScreen;
          state.cleanScreen = next;
          if (next) state.editMode = false;
        }),

      setCleanScreen: (value) =>
        set((state) => {
          state.cleanScreen = value;
          if (value) state.editMode = false;
        }),

      toggleSidebarExpanded: () =>
        set((state) => {
          state.sidebarExpanded = !state.sidebarExpanded;
        }),

      setSidebarExpanded: (expanded) =>
        set((state) => {
          state.sidebarExpanded = expanded;
        }),

      openWidgetSettings: (widgetId) =>
        set((state) => {
          if (state.widgets[widgetId]) {
            state.activeWidgetSettingsId = widgetId;
          }
        }),

      closeWidgetSettings: () =>
        set((state) => {
          state.activeWidgetSettingsId = null;
        }),

      setCanvasSettingsOpen: (open) =>
        set((state) => {
          state.canvasSettingsOpen = open;
        }),

      openWidgetLibrary: (targetGroupId = null) =>
        set((state) => {
          state.cleanScreen = false;
          state.libraryTargetGroupId = targetGroupId;
          state.libraryOpen = true;
        }),

      closeWidgetLibrary: () =>
        set((state) => {
          state.libraryOpen = false;
          state.libraryTargetGroupId = null;
        }),

      setLocale: (locale) =>
        set((state) => {
          state.locale = locale;
        }),

      updateWallpaper: (partial) =>
        set((state) => {
          Object.assign(state.wallpaper, partial);
        }),

      cycleDailyWallpaper: (step = 1) =>
        set((state) => {
          if (state.wallpaper.mode !== 'daily') {
            state.wallpaper.mode = 'daily';
            state.wallpaper.dailyIndex = 0;
            return;
          }
          const current = typeof state.wallpaper.dailyIndex === 'number' ? state.wallpaper.dailyIndex : 0;
          state.wallpaper.dailyIndex = (current + step + 8) % 8;
        }),

      updateTheme: (partial) =>
        set((state) => {
          Object.assign(state.theme, partial);
        }),

      updateSidebar: (partial) =>
        set((state) => {
          if (!state.theme.sidebar) {
            state.theme.sidebar = { position: 'left', defaultExpanded: true, widthPx: 72 };
          }
          Object.assign(state.theme.sidebar, partial);
          if (partial.defaultExpanded !== undefined) {
            state.sidebarExpanded = partial.defaultExpanded;
          }
        }),

      switchDesktop: (desktopId) =>
        set((state) => {
          if (desktopId === state.activeDesktopId) return;
          const prevIdx = state.desktops.findIndex((d) => d.id === state.activeDesktopId);
          const nextIdx = state.desktops.findIndex((d) => d.id === desktopId);
          if (nextIdx === -1) return;
          state.desktopTransitionDir = nextIdx >= prevIdx ? 1 : -1;
          loadDesktopIntoRoot(state, state.desktops[nextIdx]);
          state.activeWidgetSettingsId = null;
        }),

      stepDesktop: (delta) =>
        set((state) => {
          const count = state.desktops.length;
          if (count <= 1) return;
          const curIdx = state.desktops.findIndex((d) => d.id === state.activeDesktopId);
          if (curIdx === -1) return;
          const nextIdx = (((curIdx + delta) % count) + count) % count;
          if (nextIdx === curIdx) return;
          state.desktopTransitionDir = delta;
          loadDesktopIntoRoot(state, state.desktops[nextIdx]);
          state.activeWidgetSettingsId = null;
        }),

      addDesktop: (name, icon) => {
        const id = `desktop-${nanoid(8)}`;
        const gridId = `icon-grid-${nanoid(8)}`;
        const newDesktop: DesktopSpace = {
          id,
          name: name.trim().slice(0, 20) || '常用',
          icon,
          widgets: {
            [gridId]: {
              id: gridId,
              type: 'icon-grid',
              parentGroupId: null,
              appearance: {
                opacity: 0,
                blurPx: null,
                accentColor: 'inherit',
                showBorder: false,
                blurMode: 'none',
              },
              config: {
                iconSize: 'md',
                iconShape: 'squircle',
                iconOpacity: 92,
                showDockGlass: true,
                dockOpacity: 30,
                showTitles: true,
                showAddButton: true,
                openInNewTab: false,
                items: [],
              },
            },
          },
          groups: {},
          layouts: {
            lg: [{ i: gridId, x: 2, y: 1, w: 8, h: 3, minW: 3, minH: 2 }],
            md: [{ i: gridId, x: 1, y: 1, w: 8, h: 3, minW: 3, minH: 2 }],
            sm: [{ i: gridId, x: 0, y: 1, w: 6, h: 3, minW: 3, minH: 2 }],
            xs: [{ i: gridId, x: 0, y: 0, w: 4, h: 3, minW: 2, minH: 2 }],
          },
        };

        set((state) => {
          syncActiveDesktop(state);
          state.desktops.push(newDesktop);
          state.desktopTransitionDir = 1;
          loadDesktopIntoRoot(state, newDesktop);
          state.activeWidgetSettingsId = null;
          state.cleanScreen = false;
        });

        return id;
      },

      updateDesktop: (desktopId, patch) =>
        set((state) => {
          const desk = state.desktops.find((d) => d.id === desktopId);
          if (!desk) return;
          if (patch.name !== undefined) {
            const trimmed = patch.name.trim().slice(0, 20);
            if (trimmed) {
              desk.name = trimmed;
              desk.presetKey = undefined;
            }
          }
          if (patch.icon !== undefined) {
            desk.icon = patch.icon;
          }
        }),

      deleteDesktop: (desktopId) =>
        set((state) => {
          if (state.desktops.length <= 1) return;
          const idx = state.desktops.findIndex((d) => d.id === desktopId);
          if (idx === -1) return;
          const wasActive = state.activeDesktopId === desktopId;
          state.desktops.splice(idx, 1);
          if (wasActive) {
            const fallback = state.desktops[Math.min(idx, state.desktops.length - 1)];
            state.desktopTransitionDir = -1;
            loadDesktopIntoRoot(state, fallback);
            state.activeWidgetSettingsId = null;
          }
        }),

      reorderDesktops: (orderedIds) =>
        set((state) => {
          const map = new Map(state.desktops.map((d) => [d.id, d]));
          const next: DesktopSpace[] = [];
          for (const id of orderedIds) {
            const item = map.get(id);
            if (item) {
              next.push(item);
              map.delete(id);
            }
          }
          for (const remaining of map.values()) {
            next.push(remaining);
          }
          state.desktops = next;
        }),

      addWidget: (type, targetGroupId = null, options) => {
        const def = widgetRegistry.get(type);
        if (!def) return null;
        const id = `${type}-${nanoid(8)}`;
        const baseDefault = clonePlain(def.defaultConfig) as Record<string, unknown>;
        const initialConfig = options?.config
          ? (widgetRegistry.resolveConfig(def.type, {
              ...baseDefault,
              ...options.config,
            }) as Record<string, unknown>)
          : baseDefault;

        set((state) => {
          const requestedDesktopId = options?.targetDesktopId ?? null;
          const targetDesk =
            !targetGroupId && requestedDesktopId && requestedDesktopId !== state.activeDesktopId
              ? state.desktops.find((d) => d.id === requestedDesktopId)
              : undefined;

          if (targetDesk) {
            targetDesk.widgets[id] = {
              id,
              type: def.type,
              parentGroupId: null,
              appearance: {
                ...DEFAULT_WIDGET_APPEARANCE,
                ...def.defaultAppearance,
              },
              config: initialConfig,
            };
            appendToLayouts(
              targetDesk.layouts,
              id,
              def.defaultSize,
              def.minSize ?? { w: 2, h: 2 },
              state.theme.gridCols,
              def.maxSize,
              def.mobileSize,
            );
            return;
          }

          const resolvedGroupId =
            targetGroupId && state.groups[targetGroupId] ? targetGroupId : null;

          state.widgets[id] = {
            id,
            type: def.type,
            parentGroupId: resolvedGroupId,
            appearance: {
              ...DEFAULT_WIDGET_APPEARANCE,
              ...def.defaultAppearance,
            },
            config: initialConfig,
          };

          if (resolvedGroupId) {
            state.groups[resolvedGroupId].widgetIds.push(id);
            if (state.groups[resolvedGroupId].collapsed) {
              state.groups[resolvedGroupId].collapsed = false;
              const expandedH = Math.max(2, state.groups[resolvedGroupId].expandedHeight);
              for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
                const entry = state.layouts[bp].find((item) => item.i === resolvedGroupId);
                if (entry) {
                  entry.h = expandedH;
                  entry.minH = 2;
                }
              }
            }
          } else {
            appendToLayouts(
              state.layouts,
              id,
              def.defaultSize,
              def.minSize ?? { w: 2, h: 2 },
              state.theme.gridCols,
              def.maxSize,
              def.mobileSize,
            );
          }
          syncActiveDesktop(state);
        });

        return id;
      },

      updateWidgetConfig: (widgetId, config) =>
        set((state) => {
          if (state.widgets[widgetId]) {
            state.widgets[widgetId].config = config;
            syncActiveDesktop(state);
          }
        }),

      patchWidgetConfig: (widgetId, partial) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          if (widget) {
            widget.config = { ...widget.config, ...partial };
            syncActiveDesktop(state);
          }
        }),

      updateWidgetAppearance: (widgetId, appearance) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          if (widget) {
            widget.appearance = { ...appearance };
            syncActiveDesktop(state);
          }
        }),

      updateWidgetTitle: (widgetId, title) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          if (widget) {
            widget.title = title.trim().slice(0, 60) || undefined;
            syncActiveDesktop(state);
          }
        }),

      removeWidget: (widgetId) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          if (!widget) return;

          if (widget.parentGroupId && state.groups[widget.parentGroupId]) {
            const group = state.groups[widget.parentGroupId];
            group.widgetIds = group.widgetIds.filter((id) => id !== widgetId);
          }
          removeFromLayouts(state.layouts, widgetId);
          delete state.widgets[widgetId];
          if (state.activeWidgetSettingsId === widgetId) {
            state.activeWidgetSettingsId = null;
          }
          syncActiveDesktop(state);
        }),

      moveWidgetToGroup: (widgetId, groupId) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          const targetGroup = state.groups[groupId];
          if (!widget || !targetGroup || widget.parentGroupId === groupId) return;

          if (widget.parentGroupId && state.groups[widget.parentGroupId]) {
            const prevGroup = state.groups[widget.parentGroupId];
            prevGroup.widgetIds = prevGroup.widgetIds.filter((id) => id !== widgetId);
          } else {
            removeFromLayouts(state.layouts, widgetId);
          }

          widget.parentGroupId = groupId;
          if (!targetGroup.widgetIds.includes(widgetId)) {
            targetGroup.widgetIds.push(widgetId);
          }
          if (targetGroup.collapsed) {
            targetGroup.collapsed = false;
            const expandedH = Math.max(2, targetGroup.expandedHeight);
            for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
              const entry = state.layouts[bp].find((item) => item.i === groupId);
              if (entry) {
                entry.h = expandedH;
                entry.minH = 2;
              }
            }
          }
          syncActiveDesktop(state);
        }),

      extractWidgetFromGroup: (widgetId) =>
        set((state) => {
          const widget = state.widgets[widgetId];
          if (!widget || !widget.parentGroupId) return;
          const group = state.groups[widget.parentGroupId];
          if (group) {
            group.widgetIds = group.widgetIds.filter((id) => id !== widgetId);
          }
          widget.parentGroupId = null;

          const def = widgetRegistry.get(widget.type);
          appendToLayouts(
            state.layouts,
            widgetId,
            def?.defaultSize ?? { w: 4, h: 3 },
            def?.minSize ?? { w: 2, h: 2 },
            state.theme.gridCols,
            def?.maxSize,
            def?.mobileSize,
          );
          syncActiveDesktop(state);
        }),

      reorderGroupWidget: (groupId, widgetId, direction) =>
        set((state) => {
          const group = state.groups[groupId];
          if (!group) return;
          const index = group.widgetIds.indexOf(widgetId);
          if (index === -1) return;
          const targetIndex = direction === 'prev' ? index - 1 : index + 1;
          if (targetIndex < 0 || targetIndex >= group.widgetIds.length) return;
          const [moved] = group.widgetIds.splice(index, 1);
          group.widgetIds.splice(targetIndex, 0, moved);
          syncActiveDesktop(state);
        }),

      addGroup: (title = '新建分组') => {
        const id = `group-${nanoid(8)}`;
        set((state) => {
          state.cleanScreen = false;
          state.groups[id] = {
            id,
            title: title.trim().slice(0, 40) || '新建分组',
            collapsed: false,
            expandedHeight: 4,
            columns: 2,
            widgetIds: [],
          };
          appendToLayouts(state.layouts, id, { w: 6, h: 4 }, { w: 3, h: 2 }, state.theme.gridCols);
          syncActiveDesktop(state);
        });
        return id;
      },

      renameGroup: (groupId, title) =>
        set((state) => {
          const group = state.groups[groupId];
          if (!group) return;
          const next = title.trim().slice(0, 40);
          if (next) {
            group.title = next;
            syncActiveDesktop(state);
          }
        }),

      setGroupColumns: (groupId, columns) =>
        set((state) => {
          const group = state.groups[groupId];
          if (!group) return;
          group.columns = Math.max(1, Math.min(6, Math.round(columns)));
          syncActiveDesktop(state);
        }),

      toggleGroupCollapse: (groupId) =>
        set((state) => {
          const group = state.groups[groupId];
          if (!group) return;

          if (!group.collapsed) {
            const lgItem = state.layouts.lg.find((item) => item.i === groupId);
            if (lgItem && lgItem.h >= 2) {
              group.expandedHeight = lgItem.h;
            }
            group.collapsed = true;
            for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
              const item = state.layouts[bp].find((entry) => entry.i === groupId);
              if (item) {
                item.h = 1;
                item.minH = 1;
              }
            }
          } else {
            group.collapsed = false;
            const restoreH = Math.max(2, group.expandedHeight);
            for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
              const item = state.layouts[bp].find((entry) => entry.i === groupId);
              if (item) {
                item.h = restoreH;
                item.minH = 2;
              }
            }
          }
          syncActiveDesktop(state);
        }),

      removeGroup: (groupId, mode) =>
        set((state) => {
          const group = state.groups[groupId];
          if (!group) return;

          for (const widgetId of group.widgetIds) {
            const widget = state.widgets[widgetId];
            if (!widget) continue;
            if (mode === 'ungroup') {
              widget.parentGroupId = null;
              const def = widgetRegistry.get(widget.type);
              appendToLayouts(
                state.layouts,
                widgetId,
                def?.defaultSize ?? { w: 4, h: 3 },
                def?.minSize ?? { w: 2, h: 2 },
                state.theme.gridCols,
              );
            } else {
              delete state.widgets[widgetId];
              if (state.activeWidgetSettingsId === widgetId) {
                state.activeWidgetSettingsId = null;
              }
            }
          }

          removeFromLayouts(state.layouts, groupId);
          delete state.groups[groupId];
          syncActiveDesktop(state);
        }),

      updateLayouts: (allLayouts) =>
        set((state) => {
          for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
            const incoming = allLayouts[bp];
            if (!incoming) continue;
            state.layouts[bp] = incoming.map((item) => {
              const group = state.groups[item.i];
              if (group) {
                if (group.collapsed) {
                  return {
                    i: item.i,
                    x: item.x,
                    y: item.y,
                    w: item.w,
                    h: 1,
                    minW: item.minW ?? 3,
                    minH: 1,
                  };
                }
                if (bp === 'lg' && item.h >= 2) {
                  group.expandedHeight = item.h;
                }
              }
              return {
                i: item.i,
                x: item.x,
                y: item.y,
                w: item.w,
                h: item.h,
                minW: item.minW,
                minH: item.minH,
                maxW: item.maxW,
                maxH: item.maxH,
              };
            });
          }
          syncActiveDesktop(state);
        }),

      resizeWidget: (widgetId, w, h) =>
        set((state) => {
          const colsMap: Record<BreakpointKey, number> = {
            lg: state.theme.gridCols,
            md: Math.min(10, state.theme.gridCols),
            sm: Math.min(6, state.theme.gridCols),
            xs: 4,
          };
          let changed = false;
          for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
            const cols = colsMap[bp];
            const item = state.layouts[bp].find((entry) => entry.i === widgetId);
            if (!item) continue;
            const nextW = Math.max(1, Math.min(Math.round(w), cols));
            const nextH = Math.max(1, Math.round(h));
            item.w = nextW;
            item.h = nextH;
            item.x = Math.max(0, Math.min(item.x, cols - nextW));
            if (item.minW !== undefined && item.minW > nextW) {
              item.minW = nextW;
            }
            if (item.minH !== undefined && item.minH > nextH) {
              item.minH = nextH;
            }
            if (item.maxW !== undefined && item.maxW < nextW) {
              item.maxW = nextW;
            }
            if (item.maxH !== undefined && item.maxH < nextH) {
              item.maxH = nextH;
            }
            changed = true;
          }
          if (changed) {
            syncActiveDesktop(state);
          }
        }),

      mergeWidgetsIntoFolder: (sourceId, targetId, defaultFolderTitle = '常用集合') => {
        if (sourceId === targetId) return null;
        let outcome: 'created' | 'added' | null = null;

        set((state) => {
          const source = state.widgets[sourceId];
          const target = state.widgets[targetId];
          if (!source || !target) return;
          if (source.parentGroupId || target.parentGroupId) return;

          const isMergeable = (t: string) => t === 'shortcut' || t === 'icon-folder';
          if (!isMergeable(source.type) || !isMergeable(target.type)) return;

          const toEntries = (w: WidgetInstance): Array<Record<string, unknown>> => {
            if (w.type === 'icon-folder') {
              const rawItems = Array.isArray(w.config.items) ? w.config.items : [];
              return clonePlain(rawItems) as Array<Record<string, unknown>>;
            }
            const cfg = w.config;
            return [
              {
                id: `fi-${nanoid(8)}`,
                name: typeof cfg.name === 'string' && cfg.name.trim() ? cfg.name.trim().slice(0, 32) : 'Site',
                url: typeof cfg.url === 'string' && cfg.url.trim() ? cfg.url.trim() : 'https://github.com',
                iconMode:
                  cfg.iconMode === 'custom-url' || cfg.iconMode === 'monogram'
                    ? cfg.iconMode
                    : 'auto',
                customIconUrl: typeof cfg.customIconUrl === 'string' ? cfg.customIconUrl : '',
                iconText: typeof cfg.iconText === 'string' ? cfg.iconText.slice(0, 6) : '',
                textColor:
                  typeof cfg.textColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(cfg.textColor)
                    ? cfg.textColor
                    : '#ffffff',
                bgColor:
                  typeof cfg.bgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(cfg.bgColor)
                    ? cfg.bgColor
                    : '#0ea5e9',
                tintLogoBackground: Boolean(cfg.tintLogoBackground),
              },
            ];
          };

          const sourceEntries = toEntries(source);

          if (target.type === 'icon-folder') {
            const existing = Array.isArray(target.config.items) ? target.config.items : [];
            target.config = {
              ...target.config,
              items: [...clonePlain(existing), ...sourceEntries].slice(0, 64),
            };
            outcome = 'added';
          } else {
            const targetEntries = toEntries(target);
            const sourceTitle =
              source.type === 'icon-folder' &&
              typeof source.config.title === 'string' &&
              source.config.title.trim()
                ? source.config.title.trim().slice(0, 24)
                : '';
            const folderTitle = sourceTitle || defaultFolderTitle.trim().slice(0, 24) || '常用集合';
            target.type = 'icon-folder';
            target.title = undefined;
            target.config = {
              title: folderTitle,
              items: [...targetEntries, ...sourceEntries].slice(0, 64),
              iconShape:
                target.config.iconShape === 'circle' || target.config.iconShape === 'tech-cut'
                  ? target.config.iconShape
                  : 'squircle',
              iconOpacity:
                typeof target.config.iconOpacity === 'number'
                  ? Math.max(20, Math.min(100, target.config.iconOpacity))
                  : 92,
              showTitle: true,
              openInNewTab: Boolean(target.config.openInNewTab),
            };
            outcome = 'created';
          }

          removeFromLayouts(state.layouts, sourceId);
          delete state.widgets[sourceId];
          if (state.activeWidgetSettingsId === sourceId) {
            state.activeWidgetSettingsId = null;
          }
          syncActiveDesktop(state);
        });

        return outcome;
      },

      releaseFolder: (folderId) => {
        let released = 0;
        set((state) => {
          const folder = state.widgets[folderId];
          if (!folder || folder.type !== 'icon-folder' || folder.parentGroupId) return;
          const shortcutDef = widgetRegistry.get('shortcut');
          if (!shortcutDef) return;

          const rawItems = Array.isArray(folder.config.items) ? folder.config.items : [];
          const items = clonePlain(rawItems) as Array<Record<string, unknown>>;
          const folderCfg = folder.config;
          const baseConfig = clonePlain(shortcutDef.defaultConfig) as Record<string, unknown>;

          const colsMap: Record<BreakpointKey, number> = {
            lg: state.theme.gridCols,
            md: Math.min(10, state.theme.gridCols),
            sm: Math.min(6, state.theme.gridCols),
            xs: 4,
          };

          const anchors: Partial<Record<BreakpointKey, { x: number; y: number }>> = {};
          const occupancy: Partial<Record<BreakpointKey, Set<string>>> = {};
          for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
            const folderItem = state.layouts[bp].find((entry) => entry.i === folderId);
            anchors[bp] = folderItem ? { x: folderItem.x, y: folderItem.y } : undefined;
            const occupied = new Set<string>();
            for (const entry of state.layouts[bp]) {
              if (entry.i !== folderId) markOccupied(occupied, entry);
            }
            occupancy[bp] = occupied;
          }

          for (const item of items) {
            const id = `shortcut-${nanoid(8)}`;
            state.widgets[id] = {
              id,
              type: 'shortcut',
              parentGroupId: null,
              appearance: {
                ...DEFAULT_WIDGET_APPEARANCE,
                ...shortcutDef.defaultAppearance,
              },
              config: {
                ...baseConfig,
                name: typeof item.name === 'string' && item.name ? item.name : 'Site',
                url: typeof item.url === 'string' && item.url ? item.url : 'https://github.com',
                iconMode: item.iconMode ?? 'auto',
                customIconUrl: typeof item.customIconUrl === 'string' ? item.customIconUrl : '',
                iconText: typeof item.iconText === 'string' ? item.iconText.slice(0, 6) : '',
                textColor:
                  typeof item.textColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.textColor)
                    ? item.textColor
                    : '#ffffff',
                bgColor: typeof item.bgColor === 'string' ? item.bgColor : '#0ea5e9',
                tintLogoBackground: Boolean(item.tintLogoBackground),
                iconShape: folderCfg.iconShape ?? baseConfig.iconShape,
                iconOpacity: folderCfg.iconOpacity ?? baseConfig.iconOpacity,
                openInNewTab: Boolean(folderCfg.openInNewTab),
              },
            };

            for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
              const occupied = occupancy[bp]!;
              const anchor = anchors[bp];
              const cell =
                anchor && !occupied.has(`${anchor.x}:${anchor.y}`)
                  ? anchor
                  : findFreeUnitCell(occupied, colsMap[bp], anchor?.y ?? 0);
              const entry = { i: id, x: cell.x, y: cell.y, w: 1, h: 1, minW: 1, minH: 1 };
              markOccupied(occupied, entry);
              state.layouts[bp].push(entry);
            }
            released += 1;
          }

          removeFromLayouts(state.layouts, folderId);
          delete state.widgets[folderId];
          if (state.activeWidgetSettingsId === folderId) {
            state.activeWidgetSettingsId = null;
          }
          syncActiveDesktop(state);
        });
        return released;
      },

      getPersistedSnapshot: () => {
        const s = get();
        const clonedDesktops = structuredClone(s.desktops);
        const active = clonedDesktops.find((d) => d.id === s.activeDesktopId);
        if (active) {
          active.widgets = structuredClone(s.widgets);
          active.groups = structuredClone(s.groups);
          active.layouts = structuredClone(s.layouts);
        }
        return {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          locale: s.locale,
          wallpaper: structuredClone(s.wallpaper),
          theme: structuredClone(s.theme),
          widgets: structuredClone(s.widgets),
          groups: structuredClone(s.groups),
          layouts: structuredClone(s.layouts),
          desktops: clonedDesktops,
          activeDesktopId: s.activeDesktopId,
        };
      },

      applyImportedState: (nextState) =>
        set((state) => {
          const repaired = repairStateIntegrity(nextState);
          state.schemaVersion = repaired.schemaVersion;
          state.locale = repaired.locale;
          state.wallpaper = repaired.wallpaper;
          state.theme = repaired.theme;
          state.desktops = repaired.desktops;
          state.activeDesktopId = repaired.activeDesktopId;
          state.widgets = repaired.widgets;
          state.groups = repaired.groups;
          state.layouts = repaired.layouts;
          state.activeWidgetSettingsId = null;
          state.sidebarExpanded = repaired.theme.sidebar.defaultExpanded;
        }),

      resetToDefault: () =>
        set((state) => {
          const fresh = createDefaultDesktopState();
          state.schemaVersion = fresh.schemaVersion;
          state.wallpaper = fresh.wallpaper;
          state.theme = fresh.theme;
          state.desktops = fresh.desktops;
          state.activeDesktopId = fresh.activeDesktopId;
          state.widgets = fresh.widgets;
          state.groups = fresh.groups;
          state.layouts = fresh.layouts;
          state.activeWidgetSettingsId = null;
          state.editMode = false;
          state.cleanScreen = false;
          state.sidebarExpanded = fresh.theme.sidebar.defaultExpanded;
        }),
    })),
    {
      name: PERSIST_STORAGE_KEY,
      version: CURRENT_SCHEMA_VERSION,
      storage: createJSONStorage(() => adaptiveStateStorage),
      partialize: (state): AppPersistedState => ({
        schemaVersion: state.schemaVersion,
        locale: state.locale,
        wallpaper: state.wallpaper,
        theme: state.theme,
        widgets: state.widgets,
        groups: state.groups,
        layouts: state.layouts,
        desktops: state.desktops,
        activeDesktopId: state.activeDesktopId,
      }),
      migrate: (persistedState, version) => migratePersistedState(persistedState, version),
      merge: (persistedState, currentState) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        // Skip redundant object recreation if async chrome.storage.local matches the sync hot-boot snapshot
        if (bootPayload.rawPersistedSnapshot !== null) {
          const snapshotToCompare = bootPayload.rawPersistedSnapshot;
          bootPayload = { ...bootPayload, rawPersistedSnapshot: null };
          try {
            if (JSON.stringify(persistedState) === snapshotToCompare) {
              return {
                ...currentState,
                hydrated: true,
              };
            }
          } catch {
            // Fall through to full migration merge
          }
        }
        const repaired = migratePersistedState(persistedState, CURRENT_SCHEMA_VERSION);
        return {
          ...currentState,
          ...repaired,
          sidebarExpanded: repaired.theme.sidebar.defaultExpanded,
          hydrated: true,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (!state.hydrated) {
            state.setSidebarExpanded(state.theme.sidebar?.defaultExpanded ?? true);
            state.setHydrated(true);
          }
        }
      },
    },
  ),
);
