import { Search as SearchIcon } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { DEFAULT_SEARCH_CONFIG, type SearchConfig, SearchConfigSchema } from './schema';
import { SearchSettings } from './SearchSettings';
import { SearchWidget } from './SearchWidget';

export const searchWidgetDefinition = defineWidget<SearchConfig>({
  type: 'search',
  version: '1.0.0',
  order: 20,
  name: '多引擎搜索',
  description: '支持柔和胶囊、玻璃指令栏与终端风格，支持快捷键聚焦与按键切换引擎。',
  getMeta: (t) => ({
    name: t.search.name,
    description: t.search.description,
  }),
  category: 'search',
  icon: SearchIcon,
  defaultSize: { w: 8, h: 2 },
  mobileSize: { w: 4, h: 2 },
  minSize: { w: 4, h: 2 },
  defaultAppearance: {
    opacity: 0,
    blurPx: 0,
    showBorder: false,
    blurMode: 'none',
  },
  configSchema: SearchConfigSchema,
  defaultConfig: DEFAULT_SEARCH_CONFIG,
  Component: SearchWidget,
  ConfigPanel: SearchSettings,
});

export default searchWidgetDefinition;
