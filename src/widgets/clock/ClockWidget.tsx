import { getDayOfYear } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import type { ClockConfig } from './schema';

function getSafeTimeZone(tz: string): string | undefined {
  if (!tz || tz === 'local') return undefined;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return undefined;
  }
}

function FlipDigitCard({
  value,
  embedded,
  accentHex,
}: {
  value: string;
  embedded: boolean;
  accentHex?: string;
}) {
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-slate-900/75 font-mono font-semibold tabular-nums text-slate-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md',
        embedded ? 'h-14 w-14 text-2xl' : 'h-14 w-14 text-2xl sm:h-20 sm:w-20 sm:text-4xl md:h-24 md:w-24 md:text-5xl',
      )}
    >
      <span
        className="relative z-10 leading-none"
        style={accentHex ? { color: accentHex } : undefined}
      >
        {value}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/55 shadow-[0_1px_0_rgba(255,255,255,0.08)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/[0.05]"
      />
    </div>
  );
}

export function ClockWidget({ config, accentColor, embedded }: WidgetRenderProps<ClockConfig>) {
  const { t, intlLocale } = useI18n();
  const [now, setNow] = useState(() => new Date());
  const accent = ACCENT_PALETTES[accentColor];

  useEffect(() => {
    const intervalMs = config.showSeconds ? 1000 : 15000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [config.showSeconds]);

  const formatted = useMemo(() => {
    const tz = getSafeTimeZone(config.timezone);
    const timeFormatter = new Intl.DateTimeFormat(intlLocale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !config.use24Hour,
      timeZone: tz,
    });
    const parts = new Map(timeFormatter.formatToParts(now).map((p) => [p.type, p.value]));
    const hours = parts.get('hour') ?? '00';
    const minutes = parts.get('minute') ?? '00';
    const seconds = parts.get('second') ?? '00';
    const dayPeriod = parts.get('dayPeriod') ?? '';

    const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      weekday: 'long',
      timeZone: tz,
    });

    const h24Formatter = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: tz,
    });
    const h24Parts = new Map(h24Formatter.formatToParts(now).map((p) => [p.type, p.value]));
    const h24 = Number(h24Parts.get('hour') ?? 0) % 24;
    const m = Number(h24Parts.get('minute') ?? 0);
    const s = Number(h24Parts.get('second') ?? 0);
    const dayProgress = ((h24 * 3600 + m * 60 + s) / 86400) * 100;

    const tzNameMap = t.clock.timezones as Record<string, string>;
    const tzLabel = tzNameMap[config.timezone] ?? tz ?? t.clock.localTag;

    return {
      hours,
      minutes,
      seconds,
      dayPeriod,
      dateText: dateFormatter.format(now),
      dayProgress,
      dayOfYear: getDayOfYear(now),
      tzLabel,
    };
  }, [now, config.timezone, config.use24Hour, intlLocale, t.clock.timezones, t.clock.localTag]);

  const dayText = `${t.clock.dayLabel}${formatted.dayOfYear}${t.clock.dayUnit}`;

  if (config.themePreset === 'minimal-glass') {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-1.5',
          embedded ? 'p-3' : 'px-6 py-4',
        )}
      >
        <div
          className={cn(
            'flex items-baseline font-sans font-light tabular-nums tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.28)]',
            embedded ? 'text-4xl' : 'text-5xl sm:text-7xl lg:text-8xl',
          )}
        >
          <span>{formatted.hours}</span>
          <span className="mx-0.5 opacity-65">:</span>
          <span>{formatted.minutes}</span>
          {config.showSeconds ? (
            <span
              className={cn(
                'ml-1.5 font-normal opacity-65',
                embedded ? 'text-lg' : 'text-2xl sm:text-3xl',
              )}
            >
              {formatted.seconds}
            </span>
          ) : null}
          {!config.use24Hour && formatted.dayPeriod ? (
            <span className="ml-2 text-xs font-medium opacity-75">{formatted.dayPeriod}</span>
          ) : null}
        </div>
        {config.showDate ? (
          <div className={cn('tracking-wide opacity-85', embedded ? 'text-[11px]' : 'text-sm')}>
            {formatted.dateText}
            {config.label ? <span className="ml-2 opacity-70">· {config.label}</span> : null}
          </div>
        ) : null}
      </div>
    );
  }

  if (config.themePreset === 'flip-matrix') {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-3',
          embedded ? 'p-2.5' : 'px-5 py-4',
        )}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <FlipDigitCard value={formatted.hours} embedded={embedded} />
          <span className={cn('animate-cyber-colon font-mono text-2xl font-bold', accent.text)}>
            :
          </span>
          <FlipDigitCard value={formatted.minutes} embedded={embedded} />
          {config.showSeconds && !embedded ? (
            <>
              <span
                className={cn(
                  'animate-cyber-colon font-mono text-xl font-bold opacity-75',
                  accent.text,
                )}
              >
                :
              </span>
              <FlipDigitCard value={formatted.seconds} embedded accentHex={accent.hex} />
            </>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-[11px] opacity-85">
          {config.showDate ? <span>{formatted.dateText}</span> : null}
          {!config.use24Hour && formatted.dayPeriod ? (
            <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px]">
              {formatted.dayPeriod}
            </span>
          ) : null}
          {config.showDayProgress ? (
            <span className={cn('font-mono tabular-nums', accent.text)}>
              {formatted.dayProgress.toFixed(0)}%
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (config.themePreset === 'terminal-hud') {
    const blocks = 18;
    const filled = Math.round((formatted.dayProgress / 100) * blocks);
    const asciiBar = `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, blocks - filled))}`;

    return (
      <div
        className={cn(
          'flex h-full w-full flex-col justify-center gap-2 font-mono',
          embedded ? 'p-3 text-xs' : 'px-6 py-4',
        )}
      >
        <div className="flex items-center gap-1.5 truncate text-[11px] opacity-70">
          <span className={accent.text}>{formatted.tzLabel}</span>
          <span>›</span>
          <span>{t.clock.terminalCmd}</span>
        </div>
        <div
          className={cn(
            'flex flex-wrap items-baseline gap-2 font-semibold tabular-nums',
            embedded ? 'text-2xl' : 'text-4xl sm:text-5xl',
          )}
        >
          <span className={accent.text}>[</span>
          <span>
            {formatted.hours}:{formatted.minutes}
            {config.showSeconds ? `:${formatted.seconds}` : ''}
          </span>
          {!config.use24Hour && formatted.dayPeriod ? (
            <span className="text-sm opacity-70">{formatted.dayPeriod}</span>
          ) : null}
          <span className={accent.text}>]</span>
        </div>
        {config.showDate ? (
          <div className="text-xs opacity-80">
            {formatted.dateText} · {dayText}
          </div>
        ) : null}
        {config.showDayProgress ? (
          <div className={cn('truncate text-[11px] tabular-nums', accent.text)}>
            [{asciiBar}] {formatted.dayProgress.toFixed(1)}%
          </div>
        ) : null}
      </div>
    );
  }

  // Telemetry / subtle badge style
  return (
    <div
      className={cn(
        'flex h-full w-full flex-col justify-center gap-2',
        embedded ? 'p-3' : 'px-6 py-4',
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', accent.dot)} />
          <span className="truncate">{config.label || formatted.tzLabel}</span>
        </span>
        {!embedded ? (
          <span className="shrink-0 tabular-nums">
            {dayText} · {formatted.tzLabel}
          </span>
        ) : null}
      </div>

      <div className="flex items-baseline justify-center gap-1 font-mono tabular-nums tracking-tight">
        <span
          className={cn(
            'font-semibold leading-none',
            embedded ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-6xl lg:text-7xl',
          )}
        >
          {formatted.hours}
        </span>
        <span
          className={cn(
            'animate-cyber-colon font-light leading-none',
            accent.text,
            embedded ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl',
          )}
        >
          :
        </span>
        <span
          className={cn(
            'font-semibold leading-none',
            embedded ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-6xl lg:text-7xl',
          )}
        >
          {formatted.minutes}
        </span>
        {config.showSeconds ? (
          <span
            className={cn(
              'ml-1 font-medium leading-none opacity-80',
              accent.text,
              embedded ? 'text-lg' : 'text-2xl sm:text-3xl',
            )}
          >
            {formatted.seconds}
          </span>
        ) : null}
        {!config.use24Hour && formatted.dayPeriod ? (
          <span className="ml-1.5 text-xs font-medium opacity-75">{formatted.dayPeriod}</span>
        ) : null}
      </div>

      {config.showDate ? (
        <div
          className={cn('text-center tracking-wide opacity-85', embedded ? 'text-[11px]' : 'text-xs sm:text-sm')}
        >
          {formatted.dateText}
        </div>
      ) : null}

      {config.showDayProgress ? (
        <div className="mt-1 space-y-1">
          <div className="flex items-center justify-between text-[10px] opacity-75">
            <span>{t.clock.dayCycleLabel}</span>
            <span className={cn('font-mono tabular-nums', accent.text)}>
              {formatted.dayProgress.toFixed(1)}%
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full w-full origin-left rounded-full transition-transform duration-700 ease-out"
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, formatted.dayProgress / 100))})`,
                backgroundColor: accent.hex,
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
