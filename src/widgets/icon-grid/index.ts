import { LayoutGrid } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { IconGridSettings } from './IconGridSettings';
import { IconGridWidget } from './IconGridWidget';
import { DEFAULT_ICON_GRID_CONFIG, type IconGridConfig, IconGridConfigSchema } from './schema';

export const iconGridWidgetDefinition = defineWidget<IconGridConfig>({
  type: 'icon-grid',
  version: '1.0.0',
  order: 30,
  name: '可拖动图标栏',
  description: '类似启动台的自由拖拽图标组，日常即可长按拖动排序，支持快捷添加网址与右键编辑。',
  getMeta: (t) => ({
    name: t.iconGrid.name,
    description: t.iconGrid.description,
  }),
  category: 'navigation',
  icon: LayoutGrid,
  surface: 'frameless',
  supportsCardAppearance: false,
  defaultSize: { w: 8, h: 2 },
  mobileSize: { w: 4, h: 2 },
  minSize: { w: 3, h: 2 },
  configSchema: IconGridConfigSchema,
  defaultConfig: DEFAULT_ICON_GRID_CONFIG,
  Component: IconGridWidget,
  ConfigPanel: IconGridSettings,
});

export default iconGridWidgetDefinition;
