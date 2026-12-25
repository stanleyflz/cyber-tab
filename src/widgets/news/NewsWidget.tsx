import { format, formatDistanceToNow, subDays } from 'date-fns';
import { AlertCircle, ExternalLink, RefreshCw, Star, TrendingUp } from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import type { NewsConfig, NewsSource } from './schema';

interface NewsItem {
  id: string;
  title: string;
  url: string;
  meta: string;
  metric?: number;
  publishedAt?: string;
}

async function fetchNews(
  source: NewsSource,
  limit: number,
  untitledFallback: string,
  repoFallback: string,
): Promise<NewsItem[]> {
  if (source === 'hackernews') {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${Math.max(limit, 15)}`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      hits?: Array<{
        objectID: string;
        title?: string;
        url?: string;
        points?: number;
        author?: string;
        created_at?: string;
      }>;
    };
    return (data.hits ?? []).slice(0, limit).map((hit) => ({
      id: hit.objectID,
      title: hit.title ?? untitledFallback,
      url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      meta: hit.author ? `@${hit.author}` : 'HN',
      metric: hit.points,
      publishedAt: hit.created_at,
    }));
  }

  if (source === 'devto') {
    const res = await fetch(`https://dev.to/api/articles?top=1&per_page=${Math.max(limit, 15)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Array<{
      id: number;
      title: string;
      url: string;
      positive_reactions_count?: number;
      user?: { name?: string };
      published_at?: string;
    }>;
    return data.slice(0, limit).map((item) => ({
      id: String(item.id),
      title: item.title,
      url: item.url,
      meta: item.user?.name ?? 'DEV',
      metric: item.positive_reactions_count,
      publishedAt: item.published_at,
    }));
  }

  if (source === 'github') {
    const since = format(subDays(new Date(), 7), 'yyyy-MM-dd');
    const res = await fetch(
      `https://api.github.com/search/repositories?q=created:>${since}&sort=stars&order=desc&per_page=${Math.max(limit, 15)}`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      items?: Array<{
        id: number;
        full_name: string;
        description?: string | null;
        html_url: string;
        stargazers_count?: number;
        language?: string | null;
        created_at?: string;
      }>;
    };
    return (data.items ?? []).slice(0, limit).map((repo) => ({
      id: String(repo.id),
      title: repo.description ? `${repo.full_name} — ${repo.description}` : repo.full_name,
      url: repo.html_url,
      meta: repo.language || repoFallback,
      metric: repo.stargazers_count,
      publishedAt: repo.created_at,
    }));
  }

  const res = await fetch(
    `https://api.spaceflightnewsapi.net/v4/articles/?limit=${Math.max(limit, 15)}`,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      title: string;
      url: string;
      news_site?: string;
      published_at?: string;
    }>;
  };
  return (data.results ?? []).slice(0, limit).map((article) => ({
    id: String(article.id),
    title: article.title,
    url: article.url,
    meta: article.news_site ?? 'Space',
    publishedAt: article.published_at,
  }));
}

export function NewsWidget({ config, accentColor, updateConfig }: WidgetRenderProps<NewsConfig>) {
  const { t, dateFnsLocale } = useI18n();
  const accent = ACCENT_PALETTES[accentColor];

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    ['news-feed', config.source, config.limit],
    async ([, source, limit]) =>
      fetchNews(source, limit, t.news.untitled, t.news.repoFallback),
    {
      refreshInterval: config.refreshIntervalMin * 60 * 1000,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  const meta = t.news.sources[config.source];
  const isDense = config.themePreset === 'compact-dense';
  const isCards = config.themePreset === 'magazine-cards';

  const formatRelative = (iso?: string) => {
    if (!iso) return '';
    try {
      return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: dateFnsLocale });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden p-4">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <TrendingUp className={cn('h-4 w-4 shrink-0', accent.text)} />
          <h3 className="truncate text-xs font-semibold tracking-wide">{meta.label}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {(['hackernews', 'devto', 'github', 'spaceflight'] as NewsSource[]).map((key) => {
            const active = config.source === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateConfig({ source: key })}
                className={cn(
                  'rounded-md px-2 py-0.5 text-[11px] transition-colors',
                  active
                    ? cn(accent.bgSoft, accent.text, 'font-medium')
                    : 'opacity-70 hover:bg-white/10 hover:opacity-100',
                )}
              >
                {t.news.sources[key].short}
              </button>
            );
          })}
          <Button
            size="icon"
            variant="ghost"
            className="ml-1 h-6 w-6"
            title={t.news.refreshTitle}
            onClick={() => void mutate()}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isValidating && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 overflow-hidden">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex animate-pulse items-center gap-3 rounded-xl bg-white/10 p-2.5"
            >
              <div className="h-4 w-6 rounded bg-white/15" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-4/5 rounded bg-white/15" />
                <div className="h-2.5 w-1/3 rounded bg-white/15" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-amber-400/35 bg-amber-950/20 p-4 text-center"
        >
          <AlertCircle className="h-6 w-6 text-amber-300" />
          <p className="text-xs opacity-90">
            {t.news.fetchFail}
            {error instanceof Error ? error.message : t.news.networkError}
          </p>
          <Button size="sm" variant="secondary" onClick={() => void mutate()}>
            <RefreshCw className="h-3.5 w-3.5" />
            {t.news.retry}
          </Button>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 pr-2">
          <ul
            className={cn(
              isCards
                ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
                : isDense
                  ? 'space-y-0.5'
                  : 'space-y-1',
            )}
          >
            {(data ?? []).map((item, idx) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target={config.openInNewTab ? '_blank' : '_self'}
                  rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
                  className={cn(
                    'group/item flex transition-colors',
                    isCards
                      ? 'h-full flex-col justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.06] p-3 hover:border-white/25 hover:bg-white/[0.12]'
                      : isDense
                        ? 'items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10'
                        : 'items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-white/10',
                  )}
                >
                  {isCards ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className={cn('font-mono text-[10px] tabular-nums', accent.text)}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-60" />
                      </div>
                      <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-[10px] opacity-70">
                        <span className="truncate">{item.meta}</span>
                        {typeof item.metric === 'number' ? (
                          <span className={cn('inline-flex shrink-0 items-center gap-0.5', accent.text)}>
                            {config.source === 'github' ? <Star className="h-2.5 w-2.5" /> : null}
                            {item.metric}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : isDense ? (
                    <>
                      <span className="w-5 shrink-0 font-mono text-[10px] tabular-nums opacity-55">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="min-w-0 flex-1 truncate text-xs">{item.title}</p>
                      {typeof item.metric === 'number' ? (
                        <span className={cn('shrink-0 font-mono text-[10px] tabular-nums', accent.text)}>
                          {item.metric}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] tabular-nums opacity-55">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] leading-snug">{item.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] opacity-70">
                          <span className="truncate">{item.meta}</span>
                          {typeof item.metric === 'number' ? (
                            <span className={cn('inline-flex items-center gap-0.5', accent.text)}>
                              {config.source === 'github' ? <Star className="h-2.5 w-2.5" /> : null}
                              {item.metric} {config.source === 'github' ? '' : meta.metricLabel}
                            </span>
                          ) : null}
                          {item.publishedAt ? (
                            <span className="opacity-75">{formatRelative(item.publishedAt)}</span>
                          ) : null}
                        </div>
                      </div>

                      <ExternalLink className="mt-1 h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-60" />
                    </>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}
    </div>
  );
}
