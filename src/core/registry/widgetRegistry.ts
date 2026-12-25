import { validateWidgetDefinition } from './defineWidget';
import type { WidgetDefinition } from './types';

export interface ResolvedConfigResult<TConfig> {
  config: TConfig;
  usedFallback: boolean;
}

export type RegisterResult = { ok: true } | { ok: false; errors: string[] };

class WidgetRegistry {
  private readonly definitions = new Map<string, WidgetDefinition<unknown>>();

  register<TConfig>(definition: WidgetDefinition<TConfig>): void {
    const validated = validateWidgetDefinition(definition);
    if (!validated.ok) {
      throw new Error(
        `[WidgetRegistry] Failed to register widget: ${validated.errors.join(' ')}`,
      );
    }
    this.definitions.set(validated.definition.type, validated.definition);
  }

  registerSafe(definition: unknown): RegisterResult {
    const validated = validateWidgetDefinition(definition);
    if (!validated.ok) {
      return { ok: false, errors: validated.errors };
    }
    this.definitions.set(validated.definition.type, validated.definition);
    return { ok: true };
  }

  get(type: string): WidgetDefinition<unknown> | undefined {
    return this.definitions.get(type);
  }

  getAll(): WidgetDefinition<unknown>[] {
    return Array.from(this.definitions.values()).sort((a, b) => {
      const orderDiff = (a.order ?? 100) - (b.order ?? 100);
      if (orderDiff !== 0) return orderDiff;
      return a.type.localeCompare(b.type);
    });
  }

  has(type: string): boolean {
    return this.definitions.has(type);
  }

  unregister(type: string): boolean {
    return this.definitions.delete(type);
  }

  clear(): void {
    this.definitions.clear();
  }

  resolveConfigDetailed<TConfig = Record<string, unknown>>(
    type: string,
    rawConfig: unknown,
  ): ResolvedConfigResult<TConfig> {
    const def = this.definitions.get(type);
    if (!def) {
      return {
        config: (isPlainObject(rawConfig) ? rawConfig : {}) as TConfig,
        usedFallback: false,
      };
    }

    const strictParse = def.configSchema.safeParse(rawConfig);
    if (strictParse.success) {
      return { config: strictParse.data as TConfig, usedFallback: false };
    }

    if (isPlainObject(rawConfig) && isPlainObject(def.defaultConfig)) {
      const merged = { ...def.defaultConfig, ...rawConfig };
      const mergedParse = def.configSchema.safeParse(merged);
      if (mergedParse.success) {
        return { config: mergedParse.data as TConfig, usedFallback: true };
      }

      // Field-by-field recovery so one bad key does not wipe all valid fields.
      const repaired: Record<string, unknown> = { ...def.defaultConfig };
      for (const [key, value] of Object.entries(rawConfig)) {
        const candidate = { ...repaired, [key]: value };
        const candidateParse = def.configSchema.safeParse(candidate);
        if (candidateParse.success) {
          repaired[key] = value;
        }
      }
      const finalParse = def.configSchema.safeParse(repaired);
      if (finalParse.success) {
        return { config: finalParse.data as TConfig, usedFallback: true };
      }
    }

    return { config: def.defaultConfig as TConfig, usedFallback: true };
  }

  resolveConfig<TConfig = Record<string, unknown>>(type: string, rawConfig: unknown): TConfig {
    return this.resolveConfigDetailed<TConfig>(type, rawConfig).config;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const widgetRegistry = new WidgetRegistry();
