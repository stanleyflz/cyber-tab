import { Newspaper } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { NewsSettings } from './NewsSettings';
import { NewsWidget } from './NewsWidget';
import { DEFAULT_NEWS_CONFIG, type NewsConfig, NewsConfigSchema } from './schema';

export const newsWidgetDefinition = defineWidget<NewsConfig>({
  type: 'news',
  version: '1.0.0',
  order: 50,
  name: '科技资讯流',
  description: '内置柔和列表、高密速览与卡片杂志三种排版，支持定时缓存与手动刷新。',
  getMeta: (t) => ({
    name: t.news.name,
    description: t.news.description,
  }),
  category: 'feed',
  icon: Newspaper,
  defaultSize: { w: 7, h: 5 },
  mobileSize: { w: 4, h: 5 },
  minSize: { w: 4, h: 3 },
  configSchema: NewsConfigSchema,
  defaultConfig: DEFAULT_NEWS_CONFIG,
  Component: NewsWidget,
  ConfigPanel: NewsSettings,
});

export default newsWidgetDefinition;
