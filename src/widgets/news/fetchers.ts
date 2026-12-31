import { format, subDays } from 'date-fns';
import { isSafeHttpUrl } from '@/lib/utils';
import {
  DailyHotResponseSchema,
  DevToResponseSchema,
  GitHubResponseSchema,
  HackerNewsResponseSchema,
  SpaceflightResponseSchema,
} from './apiSchemas';
import type { NewsSource } from './schema';
import { DAILY_HOT_ENDPOINT, getDailyHotPath } from './sources';

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  meta: string;
  metric?: number;
  publishedAt?: string;
}

export interface NewsFallbacks {
  untitled: string;
  repo: string;
  sourceLabel: string;
}

export function getNewsEndpoint(source: NewsSource, limit: number): string {
  const count = Math.max(limit, 15);
  const dailyHotPath = getDailyHotPath(source);
  if (dailyHotPath) return `${DAILY_HOT_ENDPOINT}${dailyHotPath}`;
  if (source === 'hackernews') {
    return `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${count}`;
  }
  if (source === 'devto') return `https://dev.to/api/articles?top=1&per_page=${count}`;
  if (source === 'github') {
    const since = format(subDays(new Date(), 7), 'yyyy-MM-dd');
    return `https://api.github.com/search/repositories?q=created:>${since}&sort=stars&order=desc&per_page=${count}`;
  }
  return `https://api.spaceflightnewsapi.net/v4/articles/?limit=${count}`;
}

function normalizeMetric(value: number | string | undefined): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizePublishedAt(value: number | string | undefined): string | undefined {
  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  return value;
}

function sanitizeItems(items: NewsItem[], limit: number): NewsItem[] {
  return items.filter((item) => isSafeHttpUrl(item.url)).slice(0, limit);
}

export function mapNewsResponse(
  source: NewsSource,
  raw: unknown,
  limit: number,
  fallbacks: NewsFallbacks,
): NewsItem[] {
  if (source === 'hackernews') {
    const data = HackerNewsResponseSchema.parse(raw);
    return sanitizeItems(
      data.hits.map((hit) => ({
        id: String(hit.objectID),
        title: hit.title ?? fallbacks.untitled,
        url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
        meta: hit.author ? `@${hit.author}` : 'HN',
        metric: hit.points ?? undefined,
        publishedAt: hit.created_at,
      })),
      limit,
    );
  }

  if (source === 'devto') {
    const data = DevToResponseSchema.parse(raw);
    return sanitizeItems(
      data.map((item) => ({
        id: String(item.id),
        title: item.title,
        url: item.url,
        meta: item.user?.name ?? 'DEV',
        metric: item.positive_reactions_count,
        publishedAt: item.published_at,
      })),
      limit,
    );
  }

  if (source === 'github') {
    const data = GitHubResponseSchema.parse(raw);
    return sanitizeItems(
      data.items.map((repo) => ({
        id: String(repo.id),
        title: repo.description ? `${repo.full_name} — ${repo.description}` : repo.full_name,
        url: repo.html_url,
        meta: repo.language || fallbacks.repo,
        metric: repo.stargazers_count,
        publishedAt: repo.created_at,
      })),
      limit,
    );
  }

  if (source === 'spaceflight') {
    const data = SpaceflightResponseSchema.parse(raw);
    return sanitizeItems(
      data.results.map((article) => ({
        id: String(article.id),
        title: article.title,
        url: article.url,
        meta: article.news_site ?? 'Space',
        publishedAt: article.published_at,
      })),
      limit,
    );
  }

  const data = DailyHotResponseSchema.parse(raw);
  if (data.code !== 200) throw new Error(`DailyHot status ${data.code}`);
  return sanitizeItems(
    data.data.map((item, index) => ({
      id: String(item.id ?? `${source}-${index}`),
      title: item.title,
      url: item.url || item.mobileUrl || '',
      meta: fallbacks.sourceLabel,
      metric: normalizeMetric(item.hot),
      publishedAt: normalizePublishedAt(item.timestamp),
    })),
    limit,
  );
}

export async function fetchNews(
  source: NewsSource,
  limit: number,
  fallbacks: NewsFallbacks,
): Promise<NewsItem[]> {
  const response = await fetch(getNewsEndpoint(source, limit));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return mapNewsResponse(source, await response.json(), limit, fallbacks);
}
