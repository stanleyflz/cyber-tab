import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import type { z } from 'zod';
import type { Messages } from '@/core/i18n';
import type { ViewportMode } from '@/lib/viewport';
import type { AccentColor, GlassMode, Locale, WidgetAppearance } from '@/types/schema';

export const WIDGET_API_VERSION = 1;

export const WIDGET_CATEGORIES = [
  'time',
  'search',
  'navigation',
  'feed',
  'productivity',
  'system',
] as const;

export type WidgetCategory = (typeof WIDGET_CATEGORIES)[number];

/**
 * Platform surface contract:
 * - 'card': platform renders the glassmorphism card container & generic card appearance controls.
 * - 'frameless': widget renders directly onto the canvas with no outer box (e.g. desktop icons, icon dock).
 */
export type WidgetSurfaceMode = 'card' | 'frameless';

export type WidgetEditChrome = 'header' | 'minimal';

export interface WidgetSize {
  w: number;
  h: number;
}

export interface WidgetMeta {
  name: string;
  description: string;
}

export interface WidgetRenderProps<TConfig = Record<string, unknown>> {
  id: string;
  config: TConfig;
  accentColor: AccentColor;
  glassMode: GlassMode;
  locale: Locale;
  editMode: boolean;
  embedded: boolean;
  viewport: ViewportMode;
  isMobile: boolean;
  isTouch: boolean;
  gridSize: WidgetSize;
  updateConfig: (partial: Partial<TConfig>) => void;
  resizeWidget: (w: number, h: number) => void;
}

export interface WidgetConfigPanelProps<TConfig = Record<string, unknown>> {
  config: TConfig;
  locale: Locale;
  onChange: (next: TConfig) => void;
}

export interface WidgetDefinition<TConfig = Record<string, unknown>> {
  /** Plugin contract version supported by this widget. Defaults to WIDGET_API_VERSION. */
  apiVersion?: number;
  /** Semantic widget version. Defaults to '1.0.0'. */
  version?: string;
  /** Unique kebab-case identifier (e.g. 'clock', 'pomodoro-timer'). */
  type: string;
  name: string;
  description: string;
  /**
   * Self-contained bilingual metadata so third-party/community widgets do not need
   * to modify platform i18n dictionaries.
   */
  meta?: Record<Locale, WidgetMeta>;
  /** Legacy i18n resolver kept for backwards compatibility with built-in plugins. */
  getMeta?: (t: Messages) => WidgetMeta;
  category: WidgetCategory;
  /** Deterministic sort order in the Widget Library (ascending). Defaults to 100. */
  order?: number;
  icon: LucideIcon;
  defaultSize: WidgetSize;
  /** Optional default size on the 4-column mobile (`xs`) grid (1 <= w <= 4). */
  mobileSize?: WidgetSize;
  minSize?: WidgetSize;
  maxSize?: WidgetSize;
  surface?: WidgetSurfaceMode;
  /** Edit mode chrome: 'header' shows card drag bar, 'minimal' shows only a tiny corner close badge. */
  editChrome?: WidgetEditChrome;
  /** Whether corner drag resizing is enabled in Edit Mode. Defaults to true. */
  resizable?: boolean;
  supportsCardAppearance?: boolean;
  defaultAppearance?: Partial<WidgetAppearance>;
  configSchema: z.ZodType<TConfig, z.ZodTypeDef, unknown>;
  defaultConfig: TConfig;
  Component: ComponentType<WidgetRenderProps<TConfig>>;
  ConfigPanel?: ComponentType<WidgetConfigPanelProps<TConfig>>;
}
