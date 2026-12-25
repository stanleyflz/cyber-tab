import { Clock as ClockIcon } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { ClockSettings } from './ClockSettings';
import { ClockWidget } from './ClockWidget';
import { type ClockConfig, ClockConfigSchema, DEFAULT_CLOCK_CONFIG } from './schema';

export const clockWidgetDefinition = defineWidget<ClockConfig>({
  type: 'clock',
  version: '1.0.0',
  order: 10,
  name: '数字时钟',
  description: '支持极简悬浮、清晰磨砂、翻页矩阵与终端风格，兼容多时区与独立透明度调节。',
  getMeta: (t) => ({
    name: t.clock.name,
    description: t.clock.description,
  }),
  category: 'time',
  icon: ClockIcon,
  defaultSize: { w: 6, h: 3 },
  mobileSize: { w: 4, h: 3 },
  minSize: { w: 3, h: 2 },
  defaultAppearance: {
    opacity: 0,
    blurPx: 0,
    showBorder: false,
    blurMode: 'none',
  },
  configSchema: ClockConfigSchema,
  defaultConfig: DEFAULT_CLOCK_CONFIG,
  Component: ClockWidget,
  ConfigPanel: ClockSettings,
});

export default clockWidgetDefinition;
