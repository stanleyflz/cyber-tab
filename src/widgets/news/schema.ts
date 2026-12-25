import { z } from 'zod';

export const NewsSourceSchema = z.enum(['hackernews', 'devto', 'github', 'spaceflight']);
export type NewsSource = z.infer<typeof NewsSourceSchema>;

export const NewsThemePresetSchema = z.enum(['cyber-stream', 'compact-dense', 'magazine-cards']);
export type NewsThemePreset = z.infer<typeof NewsThemePresetSchema>;

export const NEWS_THEME_META: Record<NewsThemePreset, { label: string; desc: string }> = {
  'cyber-stream': { label: '赛博信息流', desc: '编号列表 + 来源热度元数据' },
  'compact-dense': { label: '高密速览', desc: '单行紧排，一屏浏览更多标题' },
  'magazine-cards': { label: '卡片杂志', desc: '独立毛玻璃子卡片，层次分明' },
};

export const SOURCE_META: Record<NewsSource, { label: string; short: string; metricLabel: string }> = {
  hackernews: { label: 'Hacker News 热门', short: 'HN', metricLabel: 'pts' },
  devto: { label: 'DEV.to 精选', short: 'DEV', metricLabel: '♥' },
  github: { label: 'GitHub 7日趋势', short: 'GH', metricLabel: '★' },
  spaceflight: { label: '航天科技速递', short: 'SPACE', metricLabel: 'news' },
};

export const NewsConfigSchema = z.object({
  source: NewsSourceSchema.default('hackernews'),
  limit: z.number().int().min(5).max(25).default(12),
  refreshIntervalMin: z.number().int().min(5).max(120).default(30),
  openInNewTab: z.boolean().default(true),
  themePreset: NewsThemePresetSchema.default('cyber-stream'),
});

export type NewsConfig = z.infer<typeof NewsConfigSchema>;

export const DEFAULT_NEWS_CONFIG: NewsConfig = {
  source: 'hackernews',
  limit: 12,
  refreshIntervalMin: 30,
  openInNewTab: true,
  themePreset: 'cyber-stream',
};
