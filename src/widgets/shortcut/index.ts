import { Link2 } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { DEFAULT_SHORTCUT_CONFIG, type ShortcutConfig, ShortcutConfigSchema } from './schema';
import { ShortcutSettings } from './ShortcutSettings';
import { ShortcutWidget } from './ShortcutWidget';

export const shortcutWidgetDefinition = defineWidget<ShortcutConfig>({
  type: 'shortcut',
  version: '1.0.0',
  order: 40,
  name: '单个网页图标',
  description: '无外框定制独立桌面图标：自动获取网页图标，失败时回退为可自选颜色的名称首字，支持右键编辑。',
  getMeta: (t) => ({
    name: t.shortcut.name,
    description: t.shortcut.description,
  }),
  category: 'navigation',
  icon: Link2,
  surface: 'frameless',
  editChrome: 'minimal',
  resizable: false,
  supportsCardAppearance: false,
  defaultSize: { w: 1, h: 1 },
  mobileSize: { w: 1, h: 1 },
  minSize: { w: 1, h: 1 },
  maxSize: { w: 6, h: 4 },
  configSchema: ShortcutConfigSchema,
  defaultConfig: DEFAULT_SHORTCUT_CONFIG,
  Component: ShortcutWidget,
  ConfigPanel: ShortcutSettings,
});

export default shortcutWidgetDefinition;
