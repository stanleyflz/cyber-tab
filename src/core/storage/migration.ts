import {
  type AppPersistedState,
  AppPersistedStateSchema,
  type BreakpointKey,
  CURRENT_SCHEMA_VERSION,
  type DesktopSpace,
  type GridItemLayout,
} from '@/types/schema';

const BREAKPOINTS: BreakpointKey[] = ['lg', 'md', 'sm', 'xs'];
const BREAKPOINT_COLS: Record<BreakpointKey, number> = {
  lg: 12,
  md: 10,
  sm: 6,
  xs: 4,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nextBottomY(items: GridItemLayout[]): number {
  let maxY = 0;
  for (const item of items) {
    const bottom = item.y + item.h;
    if (bottom > maxY) maxY = bottom;
  }
  return maxY;
}

export interface DesktopSlice {
  widgets: AppPersistedState['widgets'];
  groups: AppPersistedState['groups'];
  layouts: AppPersistedState['layouts'];
}

/**
 * Repairs widget/group ownership and layout consistency inside a single desktop.
 */
export function repairDesktopSlice(
  widgets: DesktopSlice['widgets'],
  groups: DesktopSlice['groups'],
  layouts: DesktopSlice['layouts'],
  colsLg: number,
): DesktopSlice {
  const validWidgetIds = new Set(Object.keys(widgets));
  const validGroupIds = new Set(Object.keys(groups));

  const ownedByGroup = new Map<string, string>();
  const cleanedGroups: DesktopSlice['groups'] = {};
  for (const [groupId, group] of Object.entries(groups)) {
    const seen = new Set<string>();
    const widgetIds: string[] = [];
    for (const widgetId of group.widgetIds) {
      if (!validWidgetIds.has(widgetId) || seen.has(widgetId) || ownedByGroup.has(widgetId)) {
        continue;
      }
      seen.add(widgetId);
      ownedByGroup.set(widgetId, groupId);
      widgetIds.push(widgetId);
    }
    cleanedGroups[groupId] = {
      ...group,
      widgetIds,
    };
  }

  const cleanedWidgets: DesktopSlice['widgets'] = {};
  const rootIds = new Set<string>(validGroupIds);
  for (const [widgetId, widget] of Object.entries(widgets)) {
    const owningGroup = ownedByGroup.get(widgetId) ?? null;
    if (!owningGroup && widget.parentGroupId && validGroupIds.has(widget.parentGroupId)) {
      cleanedGroups[widget.parentGroupId].widgetIds.push(widgetId);
      ownedByGroup.set(widgetId, widget.parentGroupId);
    }
    const finalParent = ownedByGroup.get(widgetId) ?? null;
    cleanedWidgets[widgetId] = {
      ...widget,
      parentGroupId: finalParent,
    };
    if (finalParent === null) {
      rootIds.add(widgetId);
    }
  }

  const colsMap: Record<BreakpointKey, number> = {
    lg: colsLg,
    md: Math.min(BREAKPOINT_COLS.md, colsLg),
    sm: Math.min(BREAKPOINT_COLS.sm, colsLg),
    xs: BREAKPOINT_COLS.xs,
  };

  const cleanedLayouts: DesktopSlice['layouts'] = { lg: [], md: [], sm: [], xs: [] };

  for (const bp of BREAKPOINTS) {
    const maxCols = colsMap[bp];
    const seen = new Set<string>();
    const items: GridItemLayout[] = [];

    for (const rawItem of layouts[bp] ?? []) {
      if (!rootIds.has(rawItem.i) || seen.has(rawItem.i)) {
        continue;
      }
      seen.add(rawItem.i);
      const group = cleanedGroups[rawItem.i];
      const clampedW = Math.max(1, Math.min(rawItem.w, maxCols));
      const clampedX = Math.max(0, Math.min(rawItem.x, Math.max(0, maxCols - clampedW)));
      items.push({
        ...rawItem,
        x: clampedX,
        w: clampedW,
        h: group?.collapsed ? 1 : Math.max(1, rawItem.h),
      });
    }

    const lgById = new Map(cleanedLayouts.lg.map((entry) => [entry.i, entry]));
    let xsCursorX = 0;
    let xsCursorY = nextBottomY(items);
    let xsRowHeight = 0;

    for (const rootId of rootIds) {
      if (seen.has(rootId)) continue;
      const isGroup = Boolean(cleanedGroups[rootId]);
      const group = cleanedGroups[rootId];
      if (bp === 'xs') {
        const lgItem = lgById.get(rootId);
        const derivedW = isGroup
          ? maxCols
          : lgItem
            ? lgItem.w <= 2
              ? Math.min(lgItem.w, maxCols)
              : maxCols
            : maxCols;
        const derivedH = isGroup
          ? group?.collapsed
            ? 1
            : group?.expandedHeight ?? 4
          : lgItem?.h ?? 3;
        if (xsCursorX > 0 && xsCursorX + derivedW > maxCols) {
          xsCursorX = 0;
          xsCursorY += xsRowHeight;
          xsRowHeight = 0;
        }
        items.push({
          i: rootId,
          x: xsCursorX,
          y: xsCursorY,
          w: derivedW,
          h: derivedH,
          minW: 1,
          minH: isGroup && group?.collapsed ? 1 : 1,
        });
        xsCursorX += derivedW;
        xsRowHeight = Math.max(xsRowHeight, derivedH);
        if (xsCursorX >= maxCols) {
          xsCursorX = 0;
          xsCursorY += xsRowHeight;
          xsRowHeight = 0;
        }
      } else {
        const defaultW = Math.min(4, maxCols);
        const defaultH = isGroup ? (group?.collapsed ? 1 : group?.expandedHeight ?? 4) : 3;
        items.push({
          i: rootId,
          x: 0,
          y: nextBottomY(items),
          w: defaultW,
          h: defaultH,
          minW: Math.min(isGroup ? 3 : 2, maxCols),
          minH: isGroup && group?.collapsed ? 1 : 2,
        });
      }
    }

    cleanedLayouts[bp] = items;
  }

  return {
    widgets: cleanedWidgets,
    groups: cleanedGroups,
    layouts: cleanedLayouts,
  };
}

/**
 * Ensures desktops list, activeDesktopId, and top-level active desktop mirror stay consistent.
 */
export function repairStateIntegrity(state: AppPersistedState): AppPersistedState {
  const colsLg = state.theme.gridCols;

  if (!state.desktops || state.desktops.length === 0) {
    const repairedSlice = repairDesktopSlice(state.widgets, state.groups, state.layouts, colsLg);
    const homeDesktop: DesktopSpace = {
      id: 'desktop-home',
      name: '主页',
      presetKey: 'home',
      icon: 'home',
      widgets: repairedSlice.widgets,
      groups: repairedSlice.groups,
      layouts: repairedSlice.layouts,
    };
    return {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      widgets: repairedSlice.widgets,
      groups: repairedSlice.groups,
      layouts: repairedSlice.layouts,
      desktops: [homeDesktop],
      activeDesktopId: homeDesktop.id,
    };
  }

  const seenIds = new Set<string>();
  const cleanedDesktops: DesktopSpace[] = [];
  for (const desk of state.desktops) {
    if (seenIds.has(desk.id)) continue;
    seenIds.add(desk.id);
    const repaired = repairDesktopSlice(desk.widgets, desk.groups, desk.layouts, colsLg);
    cleanedDesktops.push({
      ...desk,
      widgets: repaired.widgets,
      groups: repaired.groups,
      layouts: repaired.layouts,
    });
  }

  const activeDesktop =
    cleanedDesktops.find((d) => d.id === state.activeDesktopId) ?? cleanedDesktops[0];

  return {
    ...state,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    desktops: cleanedDesktops,
    activeDesktopId: activeDesktop.id,
    widgets: activeDesktop.widgets,
    groups: activeDesktop.groups,
    layouts: activeDesktop.layouts,
  };
}

/**
 * Sequential version migration entry point used by Zustand `persist` and import/export.
 */
export function migratePersistedState(
  persistedState: unknown,
  fromVersion: number,
): AppPersistedState {
  const working: Record<string, unknown> = isRecord(persistedState) ? { ...persistedState } : {};

  if (fromVersion < 1) {
    if (isRecord(working.wallpaper) && typeof working.wallpaper.blur !== 'number') {
      working.wallpaper = { ...working.wallpaper, blur: 0 };
    }
    if (!isRecord(working.groups)) {
      working.groups = {};
    }
    if (!isRecord(working.widgets)) {
      working.widgets = {};
    }
    if (!isRecord(working.layouts)) {
      working.layouts = { lg: [], md: [], sm: [], xs: [] };
    }
    working.schemaVersion = 1;
  }

  const parsed = AppPersistedStateSchema.safeParse(working);
  if (parsed.success) {
    return repairStateIntegrity(parsed.data);
  }

  const defaults = AppPersistedStateSchema.parse({});
  const candidate: Record<string, unknown> = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    locale: working.locale === 'en' ? 'en' : 'zh',
    wallpaper: isRecord(working.wallpaper)
      ? { ...defaults.wallpaper, ...working.wallpaper }
      : defaults.wallpaper,
    theme: isRecord(working.theme)
      ? {
          ...defaults.theme,
          ...working.theme,
          sidebar: isRecord(working.theme.sidebar)
            ? { ...defaults.theme.sidebar, ...working.theme.sidebar }
            : defaults.theme.sidebar,
        }
      : defaults.theme,
    widgets: isRecord(working.widgets) ? working.widgets : defaults.widgets,
    groups: isRecord(working.groups) ? working.groups : defaults.groups,
    layouts: isRecord(working.layouts) ? working.layouts : defaults.layouts,
    desktops: Array.isArray(working.desktops) ? working.desktops : [],
    activeDesktopId:
      typeof working.activeDesktopId === 'string' ? working.activeDesktopId : 'desktop-home',
  };

  const softParsed = AppPersistedStateSchema.safeParse(candidate);
  if (softParsed.success) {
    return repairStateIntegrity(softParsed.data);
  }

  return repairStateIntegrity(defaults);
}
