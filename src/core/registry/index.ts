export {
  defineWidget,
  resolveWidgetMeta,
  validateWidgetDefinition,
  WIDGET_TYPE_PATTERN,
  type WidgetValidationResult,
} from './defineWidget';
export {
  WIDGET_API_VERSION,
  WIDGET_CATEGORIES,
  type WidgetCategory,
  type WidgetConfigPanelProps,
  type WidgetDefinition,
  type WidgetEditChrome,
  type WidgetMeta,
  type WidgetRenderProps,
  type WidgetSize,
  type WidgetSurfaceMode,
} from './types';
export type { ViewportMode } from '@/lib/viewport';
export {
  type RegisterResult,
  type ResolvedConfigResult,
  widgetRegistry,
} from './widgetRegistry';
