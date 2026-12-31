import type { NewsSource } from './schema';

export const DAILY_HOT_ENDPOINT = 'https://api-hot.imsyy.top';

export const NEWS_SOURCES: ReadonlyArray<{
  id: NewsSource;
  kind: 'direct' | 'daily-hot';
  path?: '/baidu' | '/weibo' | '/zhihu';
}> = [
  { id: 'hackernews', kind: 'direct' },
  { id: 'devto', kind: 'direct' },
  { id: 'github', kind: 'direct' },
  { id: 'spaceflight', kind: 'direct' },
  { id: 'baidu', kind: 'daily-hot', path: '/baidu' },
  { id: 'weibo', kind: 'daily-hot', path: '/weibo' },
  { id: 'zhihu', kind: 'daily-hot', path: '/zhihu' },
];

export function getDailyHotPath(source: NewsSource) {
  return NEWS_SOURCES.find((item) => item.id === source)?.path;
}
