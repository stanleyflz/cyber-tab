import { formatDistanceToNow } from 'date-fns';
import { AlertCircle, ExternalLink, Inbox, RefreshCw, Star, TrendingUp } from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import { fetchNews } from './fetchers';
import type { NewsConfig, NewsSource } from './schema';
import { NEWS_SOURCES } from './sources';

export function NewsWidget({
  config,
  accentColor,
  glassMode,
  gridSize,
  updateConfig,
}: WidgetRenderProps<NewsConfig>) {
  const { t, dateFnsLocale, intlLocale } = useI18n();
  const accent = ACCENT_PALETTES[accentColor];
  const isLight = glassMode === 'light-frost';
  const accentText = isLight ? accent.lightText : accent.text;
  const meta = t.news.sources[config.source];
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    ['news-feed', config.source, config.limit],
    async ([, source, limit]) =>
      fetchNews(source, limit, {
        untitled: t.news.untitled,
        repo: t.news.repoFallback,
        sourceLabel: meta.short,
      }),
    {
      refreshInterval: config.refreshIntervalMin * 60 * 1000,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  const isDense = config.themePreset === 'compact-dense';
  const isCards = config.themePreset === 'magazine-cards';
  const useTwoColumns = isCards && gridSize.w >= 6;
  const metricFormatter = new Intl.NumberFormat(intlLocale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  const formatRelative = (iso?: string) => {
    if (!iso) return '';
    try {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      return formatDistanceToNow(date, { addSuffix: true, locale: dateFnsLocale });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden p-3.5 sm:p-4">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <TrendingUp className={cn('h-4 w-4 shrink-0', accentText)} />
          <Select
            value={config.source}
            onValueChange={(value) => updateConfig({ source: value as NewsSource })}
          >
            <SelectTrigger
              aria-label={t.news.defaultSource}
              className={cn(
                'h-7 w-32 px-2 text-[11px] sm:w-36',
                isLight ? 'border-slate-900/10 bg-slate-900/[0.05] text-slate-900' : 'border-white/10 bg-white/[0.05] text-current',
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NEWS_SOURCES.map(({ id }) => (
                <SelectItem key={id} value={id} className="text-xs">
                  {t.news.sources[id].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0"
          title={t.news.refreshTitle}
          aria-label={t.news.refreshTitle}
          onClick={() => void mutate()}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isValidating && 'animate-spin')} />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 overflow-hidden">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex animate-pulse items-center gap-3 rounded-xl bg-current/10 p-2.5">
              <div className="h-4 w-6 rounded bg-current/15" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-4/5 rounded bg-current/15" />
                <div className="h-2.5 w-1/3 rounded bg-current/15" />
              </div>
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <div
          role="alert"
          className={cn(
            'flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border p-4 text-center',
            isLight ? 'border-amber-700/20 bg-amber-100/40' : 'border-amber-400/35 bg-amber-950/20',
          )}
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
      ) : (data ?? []).length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center opacity-55">
          <Inbox className="h-6 w-6" />
          <p className="text-xs">{t.news.empty}</p>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 pr-2">
          <ul className={cn(useTwoColumns ? 'grid grid-cols-2 gap-2' : isCards ? 'grid grid-cols-1 gap-2' : isDense ? 'space-y-0.5' : 'space-y-1')}>
            {(data ?? []).map((item, index) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target={config.openInNewTab ? '_blank' : '_self'}
                  rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
                  className={cn(
                    'group/item flex transition-colors',
                    isCards
                      ? cn(
                          'h-full flex-col justify-between gap-2 rounded-xl border p-3',
                          isLight
                            ? 'border-slate-900/10 bg-slate-900/[0.04] hover:border-slate-900/20 hover:bg-slate-900/[0.08]'
                            : 'border-white/12 bg-white/[0.06] hover:border-white/25 hover:bg-white/[0.12]',
                        )
                      : isDense
                        ? 'items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-current/10'
                        : 'items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-current/10',
                  )}
                >
                  {isCards ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className={cn('font-mono text-[10px] tabular-nums', accentText)}>
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-60" />
                      </div>
                      <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{item.title}</p>
                      <div className="flex items-center justify-between gap-2 text-[10px] opacity-70">
                        <span className="truncate">{item.meta}</span>
                        {typeof item.metric === 'number' ? (
                          <span className={cn('inline-flex shrink-0 items-center gap-0.5', accentText)}>
                            {config.source === 'github' ? <Star className="h-2.5 w-2.5" /> : null}
                            {metricFormatter.format(item.metric)}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : isDense ? (
                    <>
                      <span className="w-5 shrink-0 font-mono text-[10px] tabular-nums opacity-55">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <p className="min-w-0 flex-1 truncate text-xs">{item.title}</p>
                      {typeof item.metric === 'number' ? (
                        <span className={cn('shrink-0 font-mono text-[10px] tabular-nums', accentText)}>
                          {metricFormatter.format(item.metric)}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] tabular-nums opacity-55">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] leading-snug">{item.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] opacity-70">
                          <span className="truncate">{item.meta}</span>
                          {typeof item.metric === 'number' ? (
                            <span className={cn('inline-flex items-center gap-0.5', accentText)}>
                              {config.source === 'github' ? <Star className="h-2.5 w-2.5" /> : null}
                              {metricFormatter.format(item.metric)} {config.source === 'github' ? '' : meta.metricLabel}
                            </span>
                          ) : null}
                          {item.publishedAt ? <span className="opacity-75">{formatRelative(item.publishedAt)}</span> : null}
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
