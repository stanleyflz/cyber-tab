import { FolderOpen } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { IconFolderSettings } from './IconFolderSettings';
import { IconFolderWidget } from './IconFolderWidget';
import {
  DEFAULT_ICON_FOLDER_CONFIG,
  type IconFolderConfig,
  IconFolderConfigSchema,
} from './schema';

export const iconFolderWidgetDefinition = defineWidget<IconFolderConfig>({
  type: 'icon-folder',
  version: '1.1.0',
  order: 35,
  name: 'Icon Folder',
  description: 'iPad-style frosted glass app folder with multi-size layouts and drag sorting.',
  meta: {
    zh: {
      name: '图标集合',
      description: '类似 iPad 桌面的毛玻璃图标文件夹，支持多尺寸切换、点击展开、自由添加与拖拽排序。',
    },
    en: {
      name: 'Icon Folder',
      description:
        'iPad-style frosted glass app folder with multi-size layouts, expandable overlay, quick add, and drag sorting.',
    },
  },
  category: 'navigation',
  icon: FolderOpen,
  surface: 'frameless',
  editChrome: 'minimal',
  resizable: false,
  supportsCardAppearance: false,
  defaultSize: { w: 1, h: 1 },
  mobileSize: { w: 1, h: 1 },
  minSize: { w: 1, h: 1 },
  maxSize: { w: 6, h: 4 },
  configSchema: IconFolderConfigSchema,
  defaultConfig: DEFAULT_ICON_FOLDER_CONFIG,
  Component: IconFolderWidget,
  ConfigPanel: IconFolderSettings,
});

export default iconFolderWidgetDefinition;
