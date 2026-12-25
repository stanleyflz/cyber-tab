import { ArrowRight, ChevronDown, Clock, Globe, Terminal, X } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { ACCENT_PALETTES, cn, isSafeHttpUrl } from '@/lib/utils';
import { BUILTIN_ENGINES, type SearchConfig, type SearchEngine } from './schema';

function looksLikeDirectUrl(query: string): string | null {
  if (/^https?:\/\/\S+$/i.test(query) && isSafeHttpUrl(query)) {
    return query;
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(query) && !query.includes(' ')) {
    return `https://${query}`;
  }
  return null;
}

export function SearchWidget({
  id,
  config,
  accentColor,
  embedded,
  updateConfig,
}: WidgetRenderProps<SearchConfig>) {
  const { t } = useI18n();
  const accent = ACCENT_PALETTES[accentColor];
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeEngineId, setActiveEngineId] = useState(config.defaultEngineId);
  const [enginePopoverOpen, setEnginePopoverOpen] = useState(false);

  useEffect(() => {
    setActiveEngineId(config.defaultEngineId);
  }, [config.defaultEngineId]);

  const engineLabels = t.search.engineNames as Record<string, string>;

  const engines = useMemo<SearchEngine[]>(() => {
    const list = BUILTIN_ENGINES.map((engine) => ({
      ...engine,
      name: engineLabels[engine.id] ?? engine.name,
    }));
    if (
      config.customEngineUrl.includes('{q}') &&
      isSafeHttpUrl(config.customEngineUrl.replace('{q}', 'test'))
    ) {
      list.push({
        id: 'custom',
        name: config.customEngineName || t.search.customEngineDefault,
        badge: '★',
        urlTemplate: config.customEngineUrl,
      });
    }
    return list;
  }, [config.customEngineName, config.customEngineUrl, engineLabels, t.search.customEngineDefault]);

  const activeEngine = engines.find((e) => e.id === activeEngineId) ?? engines[0];

  useEffect(() => {
    if (embedded) return;
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [embedded]);

  const navigateTo = (rawQuery: string, engine: SearchEngine = activeEngine) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    const directUrl = looksLikeDirectUrl(trimmed);
    const targetUrl =
      directUrl ?? engine.urlTemplate.replace('{q}', encodeURIComponent(trimmed));

    if (config.saveRecentSearches && !directUrl) {
      const nextRecent = [
        trimmed,
        ...config.recentSearches.filter((item) => item !== trimmed),
      ].slice(0, 8);
      updateConfig({ recentSearches: nextRecent });
    }

    if (config.openInNewTab) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.assign(targetUrl);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    navigateTo(query);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      const idx = engines.findIndex((e) => e.id === activeEngine.id);
      const next = engines[(idx + 1) % engines.length];
      setActiveEngineId(next.id);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      navigateTo(query);
    }
  };

  const selectEngine = (engineId: string) => {
    setActiveEngineId(engineId);
    updateConfig({ defaultEngineId: engineId });
    setEnginePopoverOpen(false);
    inputRef.current?.focus();
  };

  const inputId = `search-${id}`;
  const isPill = config.themePreset === 'minimal-pill';
  const isTerminal = config.themePreset === 'terminal-prompt';

  return (
    <div
      className={cn(
        'flex h-full w-full flex-col justify-center gap-2.5',
        embedded ? 'p-3' : 'px-4 py-3',
      )}
    >
      <form onSubmit={handleSubmit} className="relative flex w-full items-center">
        <label htmlFor={inputId} className="sr-only">
          {t.search.searchAriaPrefix} {activeEngine.name}
        </label>

        <div
          className={cn(
            'flex h-12 w-full items-center gap-2 border px-2.5 shadow-lg backdrop-blur-xl transition-all',
            embedded && 'h-10',
            isPill &&
              'rounded-full border-white/25 bg-slate-900/45 px-3.5 focus-within:border-white/50 focus-within:bg-slate-900/60',
            isTerminal &&
              'rounded-xl border-white/20 bg-black/55 font-mono focus-within:border-sky-300/60',
            !isPill &&
              !isTerminal &&
              'rounded-2xl border-white/20 bg-slate-900/50 focus-within:border-white/45 focus-within:bg-slate-900/65',
          )}
        >
          <Popover open={enginePopoverOpen} onOpenChange={setEnginePopoverOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`${t.search.searchAriaPrefix} ${activeEngine.name}, ${t.search.clickToSwitch}`}
                className={cn(
                  'flex h-8 shrink-0 items-center gap-1 px-2.5 text-xs font-medium text-slate-100 transition-colors',
                  isPill
                    ? 'rounded-full bg-white/15 hover:bg-white/25'
                    : isTerminal
                      ? cn('rounded-md bg-white/10 hover:bg-white/15', accent.text)
                      : 'rounded-xl border border-white/15 bg-white/10 hover:bg-white/20',
                )}
              >
                {isTerminal ? <Terminal className="h-3 w-3" /> : null}
                <span>{activeEngine.name}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-52 p-1.5">
              <div className="mb-1 px-2 py-1 text-[10px] font-medium text-slate-400">
                {t.search.switchEngineTitle}
              </div>
              {engines.map((engine) => (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => selectEngine(engine.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors hover:bg-white/10',
                    engine.id === activeEngine.id
                      ? cn(accent.bgSoft, accent.text)
                      : 'text-slate-200',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 opacity-70" />
                    {engine.name}
                  </span>
                </button>
              ))}
            </PopoverContent>
          </Popover>

          <input
            id={inputId}
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            onContextMenu={(e) => e.stopPropagation()}
            placeholder={
              isTerminal
                ? t.search.terminalPlaceholder
                : `${t.search.placeholderPrefix} ${activeEngine.name} ${t.search.placeholderSuffix}`
            }
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-slate-300/65 focus:outline-none"
          />

          <button
            type="submit"
            aria-label={t.search.submitAria}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center text-slate-100 transition-colors hover:bg-white/20 hover:text-white',
              isPill ? 'rounded-full' : 'rounded-xl',
            )}
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {config.showQuickPills && !embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {engines.map((engine) => {
              const active = engine.id === activeEngine.id;
              return (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => selectEngine(engine.id)}
                  className={cn(
                    'border px-2.5 py-0.5 text-[11px] backdrop-blur-md transition-all',
                    isPill ? 'rounded-full' : 'rounded-lg',
                    active
                      ? 'border-white/40 bg-white/20 font-medium text-white'
                      : 'border-white/10 bg-slate-900/35 text-slate-200/85 hover:border-white/25 hover:bg-white/15 hover:text-white',
                  )}
                >
                  {engine.name}
                </button>
              );
            })}
          </div>

          {config.saveRecentSearches && config.recentSearches.length > 0 ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <Clock className="h-3 w-3 shrink-0 text-slate-300/70" />
              {config.recentSearches.slice(0, 4).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => navigateTo(item)}
                  className="max-w-[120px] truncate rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-slate-100 transition-colors hover:bg-white/20"
                  title={`${t.search.researchTitle}${item}`}
                >
                  {item}
                </button>
              ))}
              <Button
                size="icon"
                variant="ghost"
                className="h-5 w-5 text-slate-300 hover:text-white"
                title={t.search.clearRecent}
                onClick={() => updateConfig({ recentSearches: [] })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
