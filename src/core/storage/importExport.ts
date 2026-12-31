import yaml from 'js-yaml';
import { widgetRegistry } from '@/core/registry/widgetRegistry';
import {
  type AppPersistedState,
  AppPersistedStateSchema,
  ExportBundleSchema,
} from '@/types/schema';
import { migratePersistedState } from './migration';
import { loadWallpaperBlob, saveWallpaperBlob } from './storageAdapter';

export type ExportFormat = 'yaml' | 'json';

export interface SerializeOptions {
  includeLocalWallpaper?: boolean;
}

export type ImportValidationResult =
  | {
      ok: true;
      state: AppPersistedState;
      warnings: string[];
    }
  | {
      ok: false;
      errors: string[];
    };

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
}

function formatZodIssues(issues: { path: (string | number)[]; message: string }[]): string[] {
  return issues.slice(0, 8).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `[${path}] ${issue.message}`;
  });
}

function isDefaultAppearance(appearance?: Record<string, unknown>): boolean {
  if (!appearance) return true;
  const opacity = appearance.opacity ?? null;
  const blurPx = appearance.blurPx ?? null;
  const accentColor = appearance.accentColor ?? 'inherit';
  const showBorder = appearance.showBorder ?? true;
  const blurMode = appearance.blurMode ?? 'md';
  return (
    opacity === null &&
    blurPx === null &&
    accentColor === 'inherit' &&
    showBorder === true &&
    blurMode === 'md'
  );
}

/**
 * Strips redundant mirror fields (root widgets/groups/layouts when desktops[] is present)
 * and default widget metadata so exported JSON files stay compact and human-readable.
 */
export function compactStateForExport(state: AppPersistedState): Record<string, unknown> {
  const compactWidgets = (widgets: AppPersistedState['widgets']) => {
    const out: Record<string, Record<string, unknown>> = {};
    for (const [id, widget] of Object.entries(widgets)) {
      const entry: Record<string, unknown> = {
        id: widget.id,
        type: widget.type,
        config: widget.config,
      };
      if (widget.title) entry.title = widget.title;
      if (widget.parentGroupId) entry.parentGroupId = widget.parentGroupId;
      if (!isDefaultAppearance(widget.appearance as unknown as Record<string, unknown>)) {
        entry.appearance = widget.appearance;
      }
      out[id] = entry;
    }
    return out;
  };

  const compactDesktops = state.desktops.map((desk) => {
    const entry: Record<string, unknown> = {
      id: desk.id,
      name: desk.name,
      icon: desk.icon,
      widgets: compactWidgets(desk.widgets),
      layouts: desk.layouts,
    };
    if (desk.presetKey) entry.presetKey = desk.presetKey;
    if (Object.keys(desk.groups).length > 0) entry.groups = desk.groups;
    return entry;
  });

  const payload: Record<string, unknown> = {
    schemaVersion: state.schemaVersion,
    locale: state.locale,
    wallpaper: state.wallpaper,
    theme: state.theme,
    desktops: compactDesktops,
    activeDesktopId: state.activeDesktopId,
  };

  if (compactDesktops.length === 0) {
    payload.widgets = compactWidgets(state.widgets);
    if (Object.keys(state.groups).length > 0) payload.groups = state.groups;
    payload.layouts = state.layouts;
  }

  return payload;
}

export async function serializeState(
  state: AppPersistedState,
  format: ExportFormat = 'json',
  options: SerializeOptions = {},
): Promise<string> {
  const bundle: Record<string, unknown> = {
    app: 'CyberTab',
    exportedAt: new Date().toISOString(),
    data: compactStateForExport(state),
  };

  if (
    options.includeLocalWallpaper &&
    state.wallpaper.mode === 'local' &&
    state.wallpaper.localBlobKey
  ) {
    const blob = await loadWallpaperBlob(state.wallpaper.localBlobKey);
    if (blob) {
      bundle.embeddedWallpaperBase64 = await blobToBase64(blob);
      bundle.embeddedWallpaperMime = blob.type || 'image/png';
    }
  }

  if (format === 'json') {
    return JSON.stringify(bundle, null, 2);
  }

  return yaml.dump(bundle, {
    indent: 2,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false,
  });
}

export async function parseAndValidateImport(rawText: string): Promise<ImportValidationResult> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, errors: ['导入内容为空，请粘贴 JSON / YAML 配置或选择备份文件。'] };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = yaml.load(trimmed);
  } catch (error) {
    const message = error instanceof Error ? error.message : '语法解析失败';
    return { ok: false, errors: [`无法解析 JSON / YAML 内容：${message}`] };
  }

  if (typeof parsedRaw !== 'object' || parsedRaw === null || Array.isArray(parsedRaw)) {
    return { ok: false, errors: ['配置根节点必须为 JSON / YAML 对象。'] };
  }

  const warnings: string[] = [];
  let embeddedWallpaperBase64: string | undefined;
  let embeddedWallpaperMime: string | undefined;
  let stateCandidate: unknown;

  const bundleCheck = ExportBundleSchema.safeParse(parsedRaw);
  if (bundleCheck.success) {
    stateCandidate = bundleCheck.data.data;
    embeddedWallpaperBase64 = bundleCheck.data.embeddedWallpaperBase64;
    embeddedWallpaperMime = bundleCheck.data.embeddedWallpaperMime;
  } else if ('app' in parsedRaw && (parsedRaw as { app?: unknown }).app === 'CyberTab') {
    return {
      ok: false,
      errors: ['CyberTab 配置包校验未通过：', ...formatZodIssues(bundleCheck.error.issues)],
    };
  } else {
    stateCandidate = parsedRaw;
  }

  const rawVersion =
    typeof (stateCandidate as { schemaVersion?: unknown })?.schemaVersion === 'number'
      ? (stateCandidate as { schemaVersion: number }).schemaVersion
      : 0;

  const strictStateCheck = AppPersistedStateSchema.safeParse(stateCandidate);
  if (!strictStateCheck.success) {
    return {
      ok: false,
      errors: ['配置结构不符合 CyberTab Schema：', ...formatZodIssues(strictStateCheck.error.issues)],
    };
  }

  const migratedState = migratePersistedState(strictStateCheck.data, rawVersion);

  // Restore embedded wallpaper blob into IndexedDB if present.
  if (embeddedWallpaperBase64) {
    try {
      const blob = base64ToBlob(embeddedWallpaperBase64, embeddedWallpaperMime ?? 'image/png');
      const newKey = await saveWallpaperBlob(blob, migratedState.wallpaper.localBlobKey);
      migratedState.wallpaper.localBlobKey = newKey;
      migratedState.wallpaper.mode = 'local';
    } catch (error) {
      warnings.push(
        `内嵌壁纸恢复失败，已回退为默认渐变背景：${error instanceof Error ? error.message : '未知错误'}`,
      );
      migratedState.wallpaper.mode = 'gradient';
      migratedState.wallpaper.localBlobKey = null;
    }
  }

  // Validate plugin widgets softly: keep unknown plugins intact and warn the user.
  const unknownTypes = new Set<string>();
  const repairedTypes = new Set<string>();

  const allWidgets = [
    ...Object.values(migratedState.widgets),
    ...migratedState.desktops.flatMap((d) => Object.values(d.widgets)),
  ];

  for (const widget of allWidgets) {
    if (!widgetRegistry.has(widget.type)) {
      unknownTypes.add(widget.type);
      continue;
    }
    const resolved = widgetRegistry.resolveConfigDetailed(widget.type, widget.config);
    if (resolved.usedFallback) {
      repairedTypes.add(widget.type);
    }
  }

  if (unknownTypes.size > 0) {
    warnings.push(
      `发现未注册的组件类型（已完整保留原数据并以占位卡显示）：${Array.from(unknownTypes).join(', ')}`,
    );
  }
  if (repairedTypes.size > 0) {
    warnings.push(
      `部分组件配置项异常，运行时将自动采用默认值修复：${Array.from(repairedTypes).join(', ')}`,
    );
  }

  return { ok: true, state: migratedState, warnings };
}
