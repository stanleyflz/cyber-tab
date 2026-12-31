import type { Messages } from '@/core/i18n';
import type { Locale } from '@/types/schema';
import {
  WIDGET_API_VERSION,
  WIDGET_CATEGORIES,
  type WidgetCategory,
  type WidgetDefinition,
  type WidgetMeta,
  type WidgetSize,
} from './types';

export const WIDGET_TYPE_PATTERN = /^[a-z][a-z0-9-]{1,47}$/;

export type WidgetValidationResult =
  | { ok: true; definition: WidgetDefinition<unknown> }
  | { ok: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRenderableComponent(value: unknown): boolean {
  if (typeof value === 'function') return true;
  if (isRecord(value) && '$$typeof' in value) return true;
  return false;
}

function isValidSize(value: unknown): value is WidgetSize {
  return (
    isRecord(value) &&
    typeof value.w === 'number' &&
    Number.isInteger(value.w) &&
    value.w >= 1 &&
    typeof value.h === 'number' &&
    Number.isInteger(value.h) &&
    value.h >= 1
  );
}

/**
 * Validates and normalizes a widget plugin definition against the platform contract.
 */
export function validateWidgetDefinition(input: unknown): WidgetValidationResult {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return { ok: false, errors: ['Widget definition must be an object.'] };
  }

  const type = input.type;
  if (typeof type !== 'string' || !WIDGET_TYPE_PATTERN.test(type)) {
    errors.push(
      `Invalid widget type "${String(type)}": must be kebab-case matching ${WIDGET_TYPE_PATTERN}.`,
    );
  }

  if (input.apiVersion !== undefined) {
    if (
      typeof input.apiVersion !== 'number' ||
      !Number.isInteger(input.apiVersion) ||
      input.apiVersion < 1 ||
      input.apiVersion > WIDGET_API_VERSION
    ) {
      errors.push(
        `Unsupported apiVersion "${String(input.apiVersion)}": expected integer in [1, ${WIDGET_API_VERSION}].`,
      );
    }
  }

  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    errors.push('Widget "name" must be a non-empty string.');
  }

  if (typeof input.description !== 'string' || input.description.trim().length === 0) {
    errors.push('Widget "description" must be a non-empty string.');
  }

  const category = input.category;
  if (
    typeof category !== 'string' ||
    !WIDGET_CATEGORIES.includes(category as WidgetCategory)
  ) {
    errors.push(
      `Invalid category "${String(category)}": must be one of ${WIDGET_CATEGORIES.join(', ')}.`,
    );
  }

  if (!input.icon || !isRenderableComponent(input.icon)) {
    errors.push('Widget "icon" must be a valid icon component.');
  }

  if (!isRenderableComponent(input.Component)) {
    errors.push('Widget "Component" must be a valid React component.');
  }

  if (input.ConfigPanel !== undefined && !isRenderableComponent(input.ConfigPanel)) {
    errors.push('Widget "ConfigPanel" must be a valid React component when provided.');
  }

  if (!isValidSize(input.defaultSize)) {
    errors.push('Widget "defaultSize" must have integer w >= 1 and h >= 1.');
  } else {
    const defSize = input.defaultSize;
    if (input.minSize !== undefined) {
      if (!isValidSize(input.minSize)) {
        errors.push('Widget "minSize" must have integer w >= 1 and h >= 1.');
      } else if (input.minSize.w > defSize.w || input.minSize.h > defSize.h) {
        errors.push('Widget "minSize" cannot exceed "defaultSize".');
      }
    }
    if (input.maxSize !== undefined) {
      if (!isValidSize(input.maxSize)) {
        errors.push('Widget "maxSize" must have integer w >= 1 and h >= 1.');
      } else if (input.maxSize.w < defSize.w || input.maxSize.h < defSize.h) {
        errors.push('Widget "maxSize" cannot be smaller than "defaultSize".');
      }
    }
    if (input.mobileSize !== undefined) {
      if (!isValidSize(input.mobileSize) || input.mobileSize.w > 4) {
        errors.push('Widget "mobileSize" must have integer 1 <= w <= 4 and h >= 1.');
      }
    }
  }

  if (
    input.surface !== undefined &&
    input.surface !== 'card' &&
    input.surface !== 'frameless'
  ) {
    errors.push(`Invalid surface "${String(input.surface)}": must be "card" or "frameless".`);
  }

  const schema = input.configSchema;
  if (!isRecord(schema) || typeof schema.safeParse !== 'function') {
    errors.push('Widget "configSchema" must be a Zod schema with a safeParse method.');
  } else {
    const check = (schema as { safeParse: (v: unknown) => { success: boolean; error?: unknown } }).safeParse(
      input.defaultConfig,
    );
    if (!check.success) {
      errors.push('Widget "defaultConfig" does not satisfy "configSchema".');
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const raw = input as unknown as WidgetDefinition<unknown>;
  const surface = raw.surface ?? 'card';
  const normalized: WidgetDefinition<unknown> = {
    ...raw,
    apiVersion: raw.apiVersion ?? WIDGET_API_VERSION,
    version: raw.version ?? '1.0.0',
    order: raw.order ?? 100,
    mobileSize: raw.mobileSize ?? {
      w: Math.min(raw.defaultSize.w, 4),
      h: raw.defaultSize.h,
    },
    surface,
    editChrome: raw.editChrome ?? (surface === 'frameless' ? 'minimal' : 'header'),
    resizable: raw.resizable ?? true,
    supportsCardAppearance:
      raw.supportsCardAppearance !== undefined ? raw.supportsCardAppearance : surface !== 'frameless',
  };

  return { ok: true, definition: normalized };
}

/**
 * Helper to declare a platform-compliant widget plugin with contract validation and default normalization.
 */
export function defineWidget<TConfig>(
  definition: WidgetDefinition<TConfig>,
): WidgetDefinition<TConfig> {
  const result = validateWidgetDefinition(definition);
  if (!result.ok) {
    throw new Error(
      `[WidgetSDK] Invalid widget definition "${definition.type}": ${result.errors.join(' ')}`,
    );
  }
  return result.definition as WidgetDefinition<TConfig>;
}

/**
 * Resolves localized display metadata for a widget:
 * self-contained `meta[locale]` -> `getMeta(t)` -> fallback `name` / `description`.
 */
export function resolveWidgetMeta(
  def: WidgetDefinition<unknown>,
  locale: Locale,
  t: Messages,
): WidgetMeta {
  const selfMeta = def.meta?.[locale];
  if (selfMeta) return selfMeta;
  const legacyMeta = def.getMeta?.(t);
  if (legacyMeta) return legacyMeta;
  return { name: def.name, description: def.description };
}
