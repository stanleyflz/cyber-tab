import { Timer } from 'lucide-react';
import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildBingUhdUrl } from '@/components/layout/WallpaperLayer';
import {
  clampSidebarSize,
  computeDesktopCanvasMaxWidth,
  computeGridBreakpoints,
  DESKTOP_TARGET_COL_WIDTH,
  MIN_SIDEBAR_PX,
} from '@/components/layout/sidebar/sidebarMetrics';
import { getMessages } from '@/core/i18n';
import {
  defineWidget,
  resolveWidgetMeta,
  validateWidgetDefinition,
  WIDGET_API_VERSION,
  widgetRegistry,
} from '@/core/registry';
import { parseAndValidateImport, serializeState } from '@/core/storage/importExport';
import { migratePersistedState } from '@/core/storage/migration';
import { createDefaultDesktopState, useAppStore } from '@/core/store/useAppStore';
import { registerBuiltinWidgets } from '@/widgets';
import {
  buildLogoCandidates,
  extractInitialChar,
  normalizeTargetUrl,
} from '@/widgets/shortcut/logoResolver';

function collectStrings(obj: unknown, prefix = ''): Array<{ path: string; value: string }> {
  if (typeof obj === 'string') return [{ path: prefix, value: obj }];
  if (typeof obj !== 'object' || obj === null) return [];
  const entries: Array<{ path: string; value: string }> = [];
  for (const [k, v] of Object.entries(obj)) {
    entries.push(...collectStrings(v, prefix ? `${prefix}.${k}` : k));
  }
  return entries;
}

describe('CyberTab core infrastructure', () => {
  beforeEach(() => {
    registerBuiltinWidgets();
  });

  it('registers all built-in plugins in widgetRegistry', () => {
    expect(widgetRegistry.has('clock')).toBe(true);
    expect(widgetRegistry.has('search')).toBe(true);
    expect(widgetRegistry.has('icon-grid')).toBe(true);
    expect(widgetRegistry.has('shortcut')).toBe(true);
    expect(widgetRegistry.has('news')).toBe(true);
    expect(widgetRegistry.getAll().length).toBeGreaterThanOrEqual(5);
  });

  it('enforces strict i18n parity with zero Chinese chars in English locale', () => {
    const zh = getMessages('zh');
    const en = getMessages('en');
    const zhPaths = collectStrings(zh)
      .map((e) => e.path)
      .sort();
    const enEntries = collectStrings(en);
    const enPaths = enEntries.map((e) => e.path).sort();
    expect(enPaths).toEqual(zhPaths);

    const leakedChinese = enEntries.filter((e) => /[\u4e00-\u9fff]/.test(e.value));
    expect(leakedChinese).toEqual([]);
  });

  it('repairs partial invalid widget configs without crashing', () => {
    const resolved = widgetRegistry.resolveConfigDetailed<{
      use24Hour: boolean;
      showSeconds: boolean;
      timezone: string;
    }>('clock', {
      use24Hour: 'invalid-bool',
      timezone: 'Asia/Tokyo',
    });

    expect(resolved.usedFallback).toBe(true);
    expect(resolved.config.use24Hour).toBe(true);
    expect(resolved.config.timezone).toBe('Asia/Tokyo');
  });

  it('round-trips desktop state via JSON export and import', async () => {
    const original = createDefaultDesktopState();
    const jsonText = await serializeState(original, 'json');
    const result = await parseAndValidateImport(jsonText);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings).toHaveLength(0);
    expect(result.state.locale).toBe(original.locale);
    expect(result.state.theme.glassMode).toBe(original.theme.glassMode);
    expect(result.state.theme.glassBlur).toBe(original.theme.glassBlur);
    expect(Object.keys(result.state.widgets).sort()).toEqual(Object.keys(original.widgets).sort());
    expect(Object.keys(result.state.groups)).toEqual(Object.keys(original.groups));
  });

  it('round-trips desktop state via YAML export and import', async () => {
    const original = createDefaultDesktopState();
    original.locale = 'en';
    original.theme.glassMode = 'light-frost';
    original.theme.glassBlur = 26;
    const yamlText = await serializeState(original, 'yaml');
    expect(yamlText).toContain('app: CyberTab');

    const result = await parseAndValidateImport(yamlText);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings).toHaveLength(0);
    expect(result.state.locale).toBe('en');
    expect(result.state.theme.glassMode).toBe('light-frost');
    expect(result.state.theme.glassBlur).toBe(26);
    expect(result.state.layouts.lg.length).toBe(original.layouts.lg.length);
  });

  it('preserves unregistered widget types on import and emits warnings', async () => {
    const state = createDefaultDesktopState();
    const home = state.desktops.find((d) => d.id === state.activeDesktopId)!;
    const futureWidget = {
      id: 'future-plugin-1',
      type: 'custom-weather-v9',
      title: '未来天气插件',
      parentGroupId: null,
      appearance: {
        opacity: null,
        blurPx: null,
        accentColor: 'inherit' as const,
        showBorder: true,
        blurMode: 'md' as const,
      },
      config: { city: 'Shanghai', unit: 'C' },
    };
    state.widgets['future-plugin-1'] = futureWidget;
    home.widgets['future-plugin-1'] = futureWidget;
    const layoutEntry = {
      i: 'future-plugin-1',
      x: 0,
      y: 14,
      w: 4,
      h: 2,
    };
    state.layouts.lg.push(layoutEntry);
    home.layouts.lg.push(layoutEntry);

    const yamlText = await serializeState(state, 'yaml');
    const result = await parseAndValidateImport(yamlText);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.widgets['future-plugin-1']).toBeDefined();
    expect(result.state.widgets['future-plugin-1'].config).toEqual({
      city: 'Shanghai',
      unit: 'C',
    });
    expect(result.warnings.some((w) => w.includes('custom-weather-v9'))).toBe(true);
  });

  it('rejects malformed syntax and invalid schemas cleanly', async () => {
    const badYaml = await parseAndValidateImport('app: [unclosed');
    expect(badYaml.ok).toBe(false);

    const badSchema = await parseAndValidateImport(
      JSON.stringify({
        app: 'CyberTab',
        exportedAt: new Date().toISOString(),
        data: {
          theme: {
            gridCols: 999,
          },
        },
      }),
    );
    expect(badSchema.ok).toBe(false);
    if (!badSchema.ok) {
      expect(badSchema.errors.length).toBeGreaterThan(0);
    }
  });

  it('migrates legacy state and repairs orphan or missing layout entries', () => {
    const legacy = {
      wallpaper: { mode: 'gradient' },
      theme: { gridCols: 12 },
      widgets: {
        'w-1': { id: 'w-1', type: 'clock', parentGroupId: null, config: {} },
      },
      groups: {
        'g-1': {
          id: 'g-1',
          title: '折叠组',
          collapsed: true,
          expandedHeight: 5,
          columns: 2,
          widgetIds: ['missing-widget'],
        },
      },
      layouts: {
        lg: [
          { i: 'orphan-item', x: 0, y: 0, w: 4, h: 3 },
          { i: 'g-1', x: 0, y: 0, w: 4, h: 5 },
        ],
        md: [],
        sm: [],
      },
    };

    const migrated = migratePersistedState(legacy, 0);
    expect(migrated.schemaVersion).toBe(4);
    expect(migrated.locale).toBe('zh');
    expect(migrated.desktops).toHaveLength(1);
    expect(migrated.activeDesktopId).toBe('desktop-home');
    expect(migrated.layouts.lg.find((item) => item.i === 'orphan-item')).toBeUndefined();
    expect(migrated.layouts.lg.find((item) => item.i === 'w-1')).toBeDefined();
    expect(migrated.layouts.lg.find((item) => item.i === 'g-1')?.h).toBe(1);
    expect(migrated.groups['g-1'].widgetIds).toEqual([]);
  });

  it('resolves shortcut URLs, Unicode initials, and safe logo candidates', () => {
    expect(normalizeTargetUrl('github.com')).toBe('https://github.com/');
    expect(normalizeTargetUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeTargetUrl('data:text/html,hi')).toBeNull();

    expect(extractInitialChar('知乎专栏', 'https://zhihu.com')).toBe('知');
    expect(extractInitialChar('github', 'https://github.com')).toBe('G');
    expect(extractInitialChar('', 'https://developer.mozilla.org')).toBe('D');
    expect(extractInitialChar('🚀 Rocket', 'https://example.com')).toBe('🚀');

    const publicCandidates = buildLogoCandidates('https://github.com/explore', 'auto', '');
    expect(publicCandidates[0]).toBe('https://github.com/favicon.ico');
    expect(publicCandidates.some((c) => c.includes('duckduckgo.com'))).toBe(true);

    const intranetCandidates = buildLogoCandidates('http://192.168.1.10:8080/admin', 'auto', '');
    expect(intranetCandidates).toEqual([
      'http://192.168.1.10:8080/favicon.ico',
      'http://192.168.1.10:8080/apple-touch-icon.png',
    ]);
    expect(buildLogoCandidates('https://github.com', 'monogram', '')).toEqual([]);
  });

  it('preserves per-widget 0% opacity, blurPx, and themePreset across YAML round-trip', async () => {
    const state = createDefaultDesktopState();
    const home = state.desktops.find((d) => d.id === state.activeDesktopId)!;
    const customAppearance = {
      opacity: 0,
      blurPx: 24,
      accentColor: 'rose' as const,
      showBorder: false,
      blurMode: 'none' as const,
    };
    state.widgets['clock-primary'].appearance = customAppearance;
    state.widgets['clock-primary'].config.themePreset = 'flip-matrix';
    home.widgets['clock-primary'].appearance = customAppearance;
    home.widgets['clock-primary'].config.themePreset = 'flip-matrix';

    const yamlText = await serializeState(state, 'yaml');
    const result = await parseAndValidateImport(yamlText);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.widgets['clock-primary'].appearance).toEqual({
      opacity: 0,
      blurPx: 24,
      accentColor: 'rose',
      showBorder: false,
      blurMode: 'none',
    });
    expect(result.state.widgets['clock-primary'].config.themePreset).toBe('flip-matrix');
  });

  it('validates surface modes and themePreset defaults across all widget types', () => {
    expect(widgetRegistry.resolveConfig<{ themePreset: string }>('clock', {}).themePreset).toBe(
      'cyber-neon',
    );
    expect(widgetRegistry.resolveConfig<{ themePreset: string }>('search', {}).themePreset).toBe(
      'cyber-bar',
    );
    expect(widgetRegistry.resolveConfig<{ themePreset: string }>('news', {}).themePreset).toBe(
      'cyber-stream',
    );
    expect(widgetRegistry.resolveConfig<{ themePreset: string }>('shortcut', {}).themePreset).toBe(
      'glass-tile',
    );
    expect(widgetRegistry.get('icon-grid')?.surface).toBe('frameless');
    expect(widgetRegistry.get('shortcut')?.surface).toBe('frameless');
    expect(widgetRegistry.get('shortcut')?.supportsCardAppearance).toBe(false);
    expect(widgetRegistry.get('clock')?.surface).toBe('card');
  });

  it('supports multi-desktop switching, creation, editing, reordering, and deletion', () => {
    const store = useAppStore.getState();
    store.resetToDefault();

    const initialDesktops = useAppStore.getState().desktops;
    expect(initialDesktops.length).toBeGreaterThanOrEqual(4);

    // Create a new desktop workspace
    const newId = useAppStore.getState().addDesktop('工作台', 'briefcase');
    expect(useAppStore.getState().activeDesktopId).toBe(newId);
    expect(useAppStore.getState().desktops.find((d) => d.id === newId)?.name).toBe('工作台');

    // Rename & change icon
    useAppStore.getState().updateDesktop(newId, { name: '常用', icon: 'heart' });
    expect(useAppStore.getState().desktops.find((d) => d.id === newId)?.name).toBe('常用');
    expect(useAppStore.getState().desktops.find((d) => d.id === newId)?.icon).toBe('heart');

    // Switch back to home and verify widget isolation
    useAppStore.getState().switchDesktop('desktop-home');
    expect(useAppStore.getState().activeDesktopId).toBe('desktop-home');
    expect(useAppStore.getState().widgets['clock-primary']).toBeDefined();

    // Step forward
    useAppStore.getState().stepDesktop(1);
    expect(useAppStore.getState().activeDesktopId).toBe('desktop-dev');

    // Reorder desktops
    const ids = useAppStore.getState().desktops.map((d) => d.id);
    const reversed = [...ids].reverse();
    useAppStore.getState().reorderDesktops(reversed);
    expect(useAppStore.getState().desktops.map((d) => d.id)).toEqual(reversed);

    // Delete created desktop
    useAppStore.getState().deleteDesktop(newId);
    expect(useAppStore.getState().desktops.some((d) => d.id === newId)).toBe(false);
  });

  it('round-trips multiple desktops through YAML export and import', async () => {
    const state = createDefaultDesktopState();
    state.activeDesktopId = 'desktop-dev';
    const devDesk = state.desktops.find((d) => d.id === 'desktop-dev')!;
    state.widgets = devDesk.widgets;
    state.groups = devDesk.groups;
    state.layouts = devDesk.layouts;

    const yamlText = await serializeState(state, 'yaml');
    const result = await parseAndValidateImport(yamlText);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.desktops.length).toBe(4);
    expect(result.state.activeDesktopId).toBe('desktop-dev');
    expect(result.state.widgets['dev-icons']).toBeDefined();
  });

  it('clamps sidebar size to [icon min, 1/8 screen] and persists sidebar config', async () => {
    expect(clampSidebarSize(20, 'left', 1440, 900)).toBe(MIN_SIDEBAR_PX);
    expect(clampSidebarSize(400, 'left', 1440, 900)).toBe(180); // 1440 / 8
    expect(clampSidebarSize(400, 'right', 1280, 720)).toBe(160); // 1280 / 8
    expect(clampSidebarSize(200, 'top', 1440, 800)).toBe(100); // 800 / 8
    expect(clampSidebarSize(12, 'bottom', 1440, 800)).toBe(MIN_SIDEBAR_PX);

    useAppStore.getState().resetToDefault();
    useAppStore.getState().updateSidebar({ position: 'right', defaultExpanded: false, widthPx: 132 });
    const s = useAppStore.getState();
    expect(s.theme.sidebar).toEqual({ position: 'right', defaultExpanded: false, widthPx: 132 });
    expect(s.sidebarExpanded).toBe(false);

    const yamlText = await serializeState(s.getPersistedSnapshot(), 'yaml');
    const parsed = await parseAndValidateImport(yamlText);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.state.theme.sidebar).toEqual({
      position: 'right',
      defaultExpanded: false,
      widthPx: 132,
    });
  });

  it('repairs legacy v1 persisted state missing theme.sidebar during migration and store merge', () => {
    const legacyV1State = {
      schemaVersion: 1,
      wallpaper: { mode: 'gradient' },
      theme: {
        accentColor: 'cyan',
        cardOpacity: 60,
        gridCols: 12,
        rowHeight: 68,
        gap: 16,
      },
      widgets: {},
      groups: {},
      layouts: { lg: [], md: [], sm: [] },
    };

    const migrated = migratePersistedState(legacyV1State, 1);
    expect(migrated.schemaVersion).toBe(4);
    expect(migrated.theme.sidebar).toEqual({
      position: 'left',
      defaultExpanded: true,
      widthPx: 72,
    });
    expect(migrated.desktops).toHaveLength(1);

    const mergeFn = useAppStore.persist.getOptions().merge;
    expect(mergeFn).toBeDefined();
    const merged = mergeFn!(legacyV1State, useAppStore.getState());
    expect(merged.theme.sidebar).toEqual({
      position: 'left',
      defaultExpanded: true,
      widthPx: 72,
    });
    expect(merged.sidebarExpanded).toBe(true);
  });

  it('auto-discovers built-in plugins in order and enforces Widget SDK contract', () => {
    widgetRegistry.clear();
    registerBuiltinWidgets();
    expect(widgetRegistry.getAll().map((d) => d.type)).toEqual([
      'clock',
      'search',
      'icon-grid',
      'icon-folder',
      'shortcut',
      'news',
    ]);

    const DummySchema = z.object({ minutes: z.number().min(1).max(120) });
    const customPlugin = defineWidget({
      type: 'pomodoro-timer',
      name: 'Pomodoro Timer',
      description: 'Focus timer widget',
      meta: {
        zh: { name: '番茄专注钟', description: '用于专注计时的组件' },
        en: { name: 'Pomodoro Timer', description: 'Focus timer widget' },
      },
      category: 'productivity',
      icon: Timer,
      defaultSize: { w: 4, h: 2 },
      minSize: { w: 2, h: 2 },
      configSchema: DummySchema,
      defaultConfig: { minutes: 25 },
      Component: () => null,
    });

    expect(customPlugin.apiVersion).toBe(WIDGET_API_VERSION);
    expect(customPlugin.surface).toBe('card');
    expect(customPlugin.supportsCardAppearance).toBe(true);

    widgetRegistry.register(customPlugin);
    const registered = widgetRegistry.get('pomodoro-timer')!;
    expect(resolveWidgetMeta(registered, 'zh', getMessages('zh')).name).toBe('番茄专注钟');
    expect(resolveWidgetMeta(registered, 'en', getMessages('en')).name).toBe('Pomodoro Timer');
    widgetRegistry.unregister('pomodoro-timer');

    // Invalid plugin definitions are rejected with descriptive errors
    const invalidType = validateWidgetDefinition({ ...customPlugin, type: 'Bad_Type!' });
    expect(invalidType.ok).toBe(false);

    const invalidCategory = validateWidgetDefinition({ ...customPlugin, category: 'unknown-cat' });
    expect(invalidCategory.ok).toBe(false);

    const invalidDefaults = validateWidgetDefinition({
      ...customPlugin,
      defaultConfig: { minutes: 999 },
    });
    expect(invalidDefaults.ok).toBe(false);
  });

  it('supports icon-folder plugin, multi-size resizeWidget clamping, and free canvas y placement', () => {
    useAppStore.getState().resetToDefault();

    const folderId = useAppStore.getState().addWidget('icon-folder');
    expect(folderId).toBeTruthy();
    expect(widgetRegistry.has('icon-folder')).toBe(true);

    const folderDef = widgetRegistry.get('icon-folder')!;
    expect(resolveWidgetMeta(folderDef, 'zh', getMessages('zh')).name).toBe('图标集合');
    expect(resolveWidgetMeta(folderDef, 'en', getMessages('en')).name).toBe('Icon Folder');
    expect(folderDef.editChrome).toBe('minimal');
    expect(folderDef.resizable).toBe(false);
    expect(widgetRegistry.get('shortcut')?.editChrome).toBe('minimal');
    expect(widgetRegistry.get('shortcut')?.resizable).toBe(false);
    expect(widgetRegistry.get('clock')?.editChrome).toBe('header');
    expect(widgetRegistry.get('clock')?.resizable).toBe(true);

    // Place freely at x=10, y=6 without top compaction
    const currentLg = useAppStore.getState().layouts.lg.map((item) =>
      item.i === folderId ? { ...item, x: 10, y: 6 } : item,
    );
    useAppStore.getState().updateLayouts({ lg: currentLg });
    const placed = useAppStore.getState().layouts.lg.find((item) => item.i === folderId)!;
    expect(placed.y).toBe(6);
    expect(placed.x).toBe(10);

    // Resize to 4x2 near right edge -> x clamps cleanly to cols - 4 = 8
    useAppStore.getState().resizeWidget(folderId!, 4, 2);
    const resizedLg = useAppStore.getState().layouts.lg.find((item) => item.i === folderId)!;
    expect(resizedLg.w).toBe(4);
    expect(resizedLg.h).toBe(2);
    expect(resizedLg.x).toBe(8);
  });

  it('supports mobile 4-column xs layouts, migration packing, and mobileSize SDK contract', () => {
    // All built-in plugins expose valid mobileSize within 4 columns
    for (const def of widgetRegistry.getAll()) {
      expect(def.mobileSize).toBeDefined();
      expect(def.mobileSize!.w).toBeGreaterThanOrEqual(1);
      expect(def.mobileSize!.w).toBeLessThanOrEqual(4);
      expect(def.mobileSize!.h).toBeGreaterThanOrEqual(1);
    }

    // Invalid mobileSize.w > 4 is rejected by SDK validator
    const sample = widgetRegistry.get('shortcut')!;
    const badMobile = validateWidgetDefinition({ ...sample, mobileSize: { w: 6, h: 1 } });
    expect(badMobile.ok).toBe(false);

    // Legacy state without layouts.xs migrates cleanly and packs 1x1 items across 4 columns
    const legacyNoXs = {
      schemaVersion: 2,
      wallpaper: { mode: 'gradient' },
      theme: { gridCols: 12 },
      widgets: {
        a: { id: 'a', type: 'shortcut', parentGroupId: null, config: {} },
        b: { id: 'b', type: 'shortcut', parentGroupId: null, config: {} },
        c: { id: 'c', type: 'clock', parentGroupId: null, config: {} },
      },
      groups: {},
      layouts: {
        lg: [
          { i: 'a', x: 0, y: 0, w: 1, h: 1 },
          { i: 'b', x: 1, y: 0, w: 1, h: 1 },
          { i: 'c', x: 2, y: 0, w: 6, h: 3 },
        ],
        md: [],
        sm: [],
      },
    };
    const migrated = migratePersistedState(legacyNoXs, 2);
    expect(migrated.schemaVersion).toBe(4);
    expect(migrated.layouts.xs.length).toBe(3);
    for (const item of migrated.layouts.xs) {
      expect(item.w).toBeLessThanOrEqual(4);
      expect(item.x + item.w).toBeLessThanOrEqual(4);
    }
    expect(migrated.layouts.xs.find((i) => i.i === 'a')?.x).toBe(0);
    expect(migrated.layouts.xs.find((i) => i.i === 'b')?.x).toBe(1);
    expect(migrated.layouts.xs.find((i) => i.i === 'c')?.w).toBe(4);
  });

  it('merges stacked shortcuts into an icon-folder and cycles Bing daily wallpaper index', () => {
    useAppStore.getState().resetToDefault();

    const s1 = useAppStore.getState().addWidget('shortcut')!;
    const s2 = useAppStore.getState().addWidget('shortcut')!;
    const s3 = useAppStore.getState().addWidget('shortcut')!;

    // Update target shortcut position to verify merged folder inherits exact coords
    const placedLg = useAppStore.getState().layouts.lg.map((item) =>
      item.i === s2 ? { ...item, x: 5, y: 4 } : item,
    );
    useAppStore.getState().updateLayouts({ lg: placedLg });

    const createdOutcome = useAppStore.getState().mergeWidgetsIntoFolder(s1, s2, '常用集合');
    expect(createdOutcome).toBe('created');
    expect(useAppStore.getState().widgets[s1]).toBeUndefined();
    const mergedFolder = useAppStore.getState().widgets[s2];
    expect(mergedFolder.type).toBe('icon-folder');
    expect((mergedFolder.config.items as unknown[]).length).toBe(2);
    const folderLayout = useAppStore.getState().layouts.lg.find((i) => i.i === s2)!;
    expect(folderLayout.x).toBe(5);
    expect(folderLayout.y).toBe(4);

    // Stack third shortcut into the newly created folder
    const addedOutcome = useAppStore.getState().mergeWidgetsIntoFolder(s3, s2, '常用集合');
    expect(addedOutcome).toBe('added');
    expect(useAppStore.getState().widgets[s3]).toBeUndefined();
    expect((useAppStore.getState().widgets[s2].config.items as unknown[]).length).toBe(3);

    // Cycle Bing daily wallpaper index 0..7 -> 0
    expect(useAppStore.getState().wallpaper.mode).toBe('gradient');
    useAppStore.getState().cycleDailyWallpaper(1);
    expect(useAppStore.getState().wallpaper.mode).toBe('daily');
    expect(useAppStore.getState().wallpaper.dailyIndex).toBe(0);
    for (let expected = 1; expected <= 7; expected += 1) {
      useAppStore.getState().cycleDailyWallpaper(1);
      expect(useAppStore.getState().wallpaper.dailyIndex).toBe(expected);
    }
    useAppStore.getState().cycleDailyWallpaper(1);
    expect(useAppStore.getState().wallpaper.dailyIndex).toBe(0);
  });

  it('upgrades Bing daily wallpaper URLs to 4K UHD with fallback and uses square 88px default rowHeight', () => {
    const resolved = buildBingUhdUrl({
      urlbase: '/th?id=OHR.Sample_EN-US12345',
      url: '/th?id=OHR.Sample_EN-US12345_1920x1080.jpg&rf=LaDigue_1920x1080.jpg',
    });
    expect(resolved?.uhdUrl).toBe('https://www.bing.com/th?id=OHR.Sample_EN-US12345_UHD.jpg');
    expect(resolved?.fallbackUrl).toBe(
      'https://www.bing.com/th?id=OHR.Sample_EN-US12345_1920x1080.jpg&rf=LaDigue_1920x1080.jpg',
    );

    const upgraded = buildBingUhdUrl({
      url: 'https://www.bing.com/th?id=OHR.Legacy_1366x768.jpg',
    });
    expect(upgraded?.uhdUrl).toBe('https://www.bing.com/th?id=OHR.Legacy_UHD.jpg');
    expect(upgraded?.fallbackUrl).toBe('https://www.bing.com/th?id=OHR.Legacy_1366x768.jpg');

    expect(createDefaultDesktopState().theme.rowHeight).toBe(88);
  });

  it('caps desktop canvas maxWidth to compact 78px columns while keeping lg breakpoint active', () => {
    expect(DESKTOP_TARGET_COL_WIDTH).toBe(78);

    const maxWidth = computeDesktopCanvasMaxWidth(12, 16, 108);
    expect(maxWidth).toBe(1220);

    const bp = computeGridBreakpoints(12, 16);
    expect(bp).toEqual({ lg: 1080, md: 820, sm: 616, xs: 0 });
    expect(maxWidth - 108).toBeGreaterThanOrEqual(bp.lg);

    for (const cols of [8, 12, 16, 24]) {
      const result = computeGridBreakpoints(cols, 16);
      expect(result.xs).toBeLessThan(result.sm);
      expect(result.sm).toBeLessThan(result.md);
      expect(result.md).toBeLessThan(result.lg);
    }
  });
});
