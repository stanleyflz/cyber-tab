import { widgetRegistry } from '@/core/registry';

type WidgetModule = Record<string, unknown> & {
  default?: unknown;
};

const widgetModules = import.meta.glob<WidgetModule>('./*/index.ts', { eager: true });

function extractWidgetDefinition(mod: WidgetModule): unknown {
  if (mod.default !== undefined) {
    return mod.default;
  }
  for (const [key, value] of Object.entries(mod)) {
    if (key.endsWith('WidgetDefinition')) {
      return value;
    }
  }
  return undefined;
}

/**
 * Zero-touch plugin auto-discovery hub.
 * Any `src/widgets/<kebab-id>/index.ts` exporting a `defineWidget(...)` definition
 * as default (or `*WidgetDefinition`) is automatically validated and registered.
 */
export function registerBuiltinWidgets(): void {
  if (widgetRegistry.getAll().length > 0) {
    return;
  }

  for (const [modulePath, mod] of Object.entries(widgetModules)) {
    const candidate = extractWidgetDefinition(mod);
    if (!candidate) {
      console.warn(`[WidgetSDK] Skipped "${modulePath}": no default or *WidgetDefinition export.`);
      continue;
    }
    const result = widgetRegistry.registerSafe(candidate);
    if (!result.ok) {
      console.warn(
        `[WidgetSDK] Skipped invalid widget plugin "${modulePath}": ${result.errors.join(' ')}`,
      );
    }
  }
}
