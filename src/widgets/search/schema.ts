import { z } from 'zod';

export interface SearchEngine {
  id: string;
  name: string;
  badge: string;
  urlTemplate: string;
}

export const BUILTIN_ENGINES: SearchEngine[] = [
  { id: 'google', name: 'Google', badge: 'G', urlTemplate: 'https://www.google.com/search?q={q}' },
  { id: 'bing', name: 'Bing', badge: 'B', urlTemplate: 'https://www.bing.com/search?q={q}' },
  { id: 'duckduckgo', name: 'DuckDuckGo', badge: 'DDG', urlTemplate: 'https://duckduckgo.com/?q={q}' },
  { id: 'github', name: 'GitHub', badge: 'GH', urlTemplate: 'https://github.com/search?q={q}' },
  { id: 'baidu', name: '百度', badge: 'BD', urlTemplate: 'https://www.baidu.com/s?wd={q}' },
  { id: 'perplexity', name: 'Perplexity', badge: 'AI', urlTemplate: 'https://www.perplexity.ai/search?q={q}' },
];

export const SearchThemePresetSchema = z.enum(['cyber-bar', 'minimal-pill', 'terminal-prompt']);
export type SearchThemePreset = z.infer<typeof SearchThemePresetSchema>;

export const SEARCH_THEME_META: Record<SearchThemePreset, { label: string; desc: string }> = {
  'cyber-bar': { label: '霓虹指令栏', desc: '棱角科技边框 + 引擎徽标' },
  'minimal-pill': { label: '极简胶囊', desc: '圆角柔光胶囊，清爽百搭' },
  'terminal-prompt': { label: '终端提示符', desc: '等宽 >_ 命令行搜索体验' },
};

export const SearchConfigSchema = z.object({
  defaultEngineId: z.string().default('google'),
  openInNewTab: z.boolean().default(false),
  showQuickPills: z.boolean().default(true),
  saveRecentSearches: z.boolean().default(true),
  recentSearches: z.array(z.string().max(120)).max(8).default([]),
  customEngineName: z.string().max(24).default('自定义'),
  customEngineUrl: z.string().default(''),
  themePreset: SearchThemePresetSchema.default('cyber-bar'),
});

export type SearchConfig = z.infer<typeof SearchConfigSchema>;

export const DEFAULT_SEARCH_CONFIG: SearchConfig = {
  defaultEngineId: 'google',
  openInNewTab: false,
  showQuickPills: true,
  saveRecentSearches: true,
  recentSearches: [],
  customEngineName: '自定义',
  customEngineUrl: '',
  themePreset: 'cyber-bar',
};
