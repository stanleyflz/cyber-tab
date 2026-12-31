import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import {
  getClockSnapshot,
  getHandAngles,
  getNextClockDelay,
  getSafeTimeZone,
} from './clockTime';
import type { ClockConfig } from './schema';

function FlipDigitCard({
  value,
  compact,
  accentHex,
}: {
  value: string;
  compact: boolean;
  accentHex?: string;
}) {
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-slate-900/75 font-mono font-semibold tabular-nums text-slate-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_10px_24px_rgba(0,0,0,0.28)] backdrop-blur-md',
        compact
          ? 'h-14 w-14 text-2xl'
          : 'h-16 w-16 text-3xl sm:h-20 sm:w-20 sm:text-4xl md:h-24 md:w-24 md:text-5xl',
      )}
    >
      <span className="relative z-10 leading-none" style={accentHex ? { color: accentHex } : undefined}>
        {value}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/55 shadow-[0_1px_0_rgba(255,255,255,0.08)]"
      />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/[0.05]" />
    </div>
  );
}

function DayProgress({
  value,
  accentHex,
  label,
  className,
}: {
  value: number;
  accentHex: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn('w-full space-y-1', className)}>
      <div className="flex items-center justify-between text-[10px] opacity-75">
        <span>{label}</span>
        <span className="font-mono tabular-nums" style={{ color: accentHex }}>
          {value.toFixed(1)}%
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-current/15">
        <div
          className="h-full w-full origin-left rounded-full transition-transform duration-700 ease-out"
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, value / 100))})`,
            backgroundColor: accentHex,
          }}
        />
      </div>
    </div>
  );
}

export function ClockWidget({
  config,
  accentColor,
  glassMode,
  embedded,
  gridSize,
}: WidgetRenderProps<ClockConfig>) {
  const { t, intlLocale } = useI18n();
  const [now, setNow] = useState(() => new Date());
  const accent = ACCENT_PALETTES[accentColor];
  const compact = embedded || gridSize.w <= 3;
  const short = gridSize.h <= 2;
  const isLight = glassMode === 'light-frost';

  useEffect(() => {
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, getNextClockDelay(new Date(), config.showSeconds));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [config.showSeconds]);

  const formatted = useMemo(() => {
    const snapshot = getClockSnapshot(now, config.timezone, intlLocale, config.use24Hour);
    const tz = getSafeTimeZone(config.timezone);
    const tzNameMap = t.clock.timezones as Record<string, string>;
    return {
      ...snapshot,
      tzLabel: tzNameMap[config.timezone] ?? tz ?? t.clock.localTag,
    };
  }, [now, config.timezone, config.use24Hour, intlLocale, t.clock.timezones, t.clock.localTag]);

  const dayText = `${t.clock.dayLabel}${formatted.dayOfYear}${t.clock.dayUnit}`;

  if (config.themePreset === 'analog-dial') {
    const angles = getHandAngles(formatted.hour24, formatted.minute, formatted.second);
    return (
      <div className={cn('flex h-full w-full flex-col items-center justify-center gap-2', compact ? 'p-2.5' : 'p-4')}>
        {config.label && !short ? (
          <div className="max-w-full truncate text-[10px] font-medium uppercase tracking-[0.18em] opacity-65">
            {config.label}
          </div>
        ) : null}
        <div
          role="img"
          aria-label={`${formatted.hours}:${formatted.minutes}:${formatted.seconds}`}
          className={cn(
            'relative shrink-0 rounded-full border shadow-[inset_0_1px_12px_rgba(255,255,255,0.08)]',
            isLight ? 'border-slate-900/15 bg-white/30' : 'border-white/20 bg-slate-950/25',
            short ? 'h-20 w-20' : compact ? 'h-24 w-24' : 'h-32 w-32 sm:h-36 sm:w-36',
          )}
        >
          {Array.from({ length: 12 }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="absolute inset-0"
              style={{ transform: `rotate(${index * 30}deg)` }}
            >
              <span
                className={cn(
                  'absolute left-1/2 top-[5%] -translate-x-1/2 rounded-full bg-current',
                  index % 3 === 0 ? 'h-[8%] w-[2px] opacity-80' : 'h-[5%] w-px opacity-35',
                )}
              />
            </span>
          ))}
          <span
            aria-hidden="true"
            className="absolute bottom-1/2 left-[calc(50%-1.5px)] h-[25%] w-[3px] origin-bottom rounded-full bg-current"
            style={{ transform: `rotate(${angles.hour}deg)` }}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-1/2 left-[calc(50%-1px)] h-[35%] w-[2px] origin-bottom rounded-full"
            style={{ transform: `rotate(${angles.minute}deg)`, backgroundColor: accent.hex }}
          />
          {config.showSeconds ? (
            <span
              aria-hidden="true"
              className="absolute bottom-1/2 left-[calc(50%-0.5px)] h-[39%] w-px origin-bottom rounded-full opacity-75 transition-transform duration-200"
              style={{ transform: `rotate(${angles.second}deg)`, backgroundColor: accent.hex }}
            />
          ) : null}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: accent.hex }}
          />
        </div>
        {config.showDate ? (
          <div className={cn('max-w-full truncate text-center opacity-80', compact ? 'text-[10px]' : 'text-xs')}>
            {formatted.dateText}
          </div>
        ) : null}
        {config.showDayProgress && !short ? (
          <DayProgress
            value={formatted.dayProgress}
            accentHex={accent.hex}
            label={t.clock.dayCycleLabel}
            className="max-w-56"
          />
        ) : null}
      </div>
    );
  }

  if (config.themePreset === 'bold-digital') {
    return (
      <div className={cn('flex h-full w-full flex-col justify-center gap-2', compact ? 'p-3' : 'px-6 py-4')}>
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] opacity-65">
          <span className="truncate">{config.label || formatted.tzLabel}</span>
          {!compact && !config.use24Hour && formatted.dayPeriod ? <span>{formatted.dayPeriod}</span> : null}
        </div>
        <div className="flex min-w-0 items-baseline justify-center font-sans font-semibold tabular-nums tracking-[-0.07em]">
          <span className={cn(compact ? 'text-4xl' : short ? 'text-5xl' : 'text-6xl sm:text-8xl')}>
            {formatted.hours}
          </span>
          <span className={cn('mx-1 font-light', accent.text, compact ? 'text-3xl' : 'text-5xl sm:text-7xl')}>
            :
          </span>
          <span className={cn(compact ? 'text-4xl' : short ? 'text-5xl' : 'text-6xl sm:text-8xl')} style={{ color: accent.hex }}>
            {formatted.minutes}
          </span>
          {config.showSeconds ? (
            <span className={cn('ml-2 font-mono font-normal tracking-normal opacity-60', compact ? 'text-base' : 'text-xl sm:text-2xl')}>
              {formatted.seconds}
            </span>
          ) : null}
        </div>
        {config.showDate ? (
          <div className={cn('truncate text-center opacity-75', compact ? 'text-[10px]' : 'text-xs sm:text-sm')}>
            {formatted.dateText}
          </div>
        ) : null}
        {config.showDayProgress && !short ? (
          <DayProgress value={formatted.dayProgress} accentHex={accent.hex} label={t.clock.dayCycleLabel} />
        ) : null}
      </div>
    );
  }

  if (config.themePreset === 'minimal-glass') {
    return (
      <div className={cn('flex h-full w-full flex-col items-center justify-center gap-1.5', compact ? 'p-3' : 'px-6 py-4')}>
        <div
          className={cn(
            'flex items-baseline font-sans font-light tabular-nums tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.28)]',
            compact ? 'text-4xl' : short ? 'text-5xl' : 'text-5xl sm:text-7xl lg:text-8xl',
          )}
        >
          <span>{formatted.hours}</span>
          <span className="mx-0.5 opacity-65">:</span>
          <span>{formatted.minutes}</span>
          {config.showSeconds ? (
            <span className={cn('ml-1.5 font-normal opacity-65', compact ? 'text-lg' : 'text-2xl sm:text-3xl')}>
              {formatted.seconds}
            </span>
          ) : null}
          {!config.use24Hour && formatted.dayPeriod ? (
            <span className="ml-2 text-xs font-medium opacity-75">{formatted.dayPeriod}</span>
          ) : null}
        </div>
        {config.showDate ? (
          <div className={cn('max-w-full truncate tracking-wide opacity-85', compact ? 'text-[11px]' : 'text-sm')}>
            {formatted.dateText}
            {config.label ? <span className="ml-2 opacity-70">· {config.label}</span> : null}
          </div>
        ) : null}
        {config.showDayProgress && !short ? (
          <DayProgress
            value={formatted.dayProgress}
            accentHex={accent.hex}
            label={t.clock.dayCycleLabel}
            className="mt-1 max-w-64"
          />
        ) : null}
      </div>
    );
  }

  if (config.themePreset === 'flip-matrix') {
    return (
      <div className={cn('flex h-full w-full flex-col items-center justify-center gap-3', compact ? 'p-2.5' : 'px-5 py-4')}>
        <div className="flex items-center gap-2 sm:gap-3">
          <FlipDigitCard value={formatted.hours} compact={compact} />
          <span className={cn('animate-cyber-colon font-mono text-2xl font-bold', accent.text)}>:</span>
          <FlipDigitCard value={formatted.minutes} compact={compact} />
          {config.showSeconds && !compact ? (
            <>
              <span className={cn('animate-cyber-colon font-mono text-xl font-bold opacity-75', accent.text)}>:</span>
              <FlipDigitCard value={formatted.seconds} compact accentHex={accent.hex} />
            </>
          ) : null}
        </div>
        <div className="flex max-w-full items-center gap-3 truncate text-[11px] opacity-85">
          {config.showDate ? <span className="truncate">{formatted.dateText}</span> : null}
          {!config.use24Hour && formatted.dayPeriod ? (
            <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px]">
              {formatted.dayPeriod}
            </span>
          ) : null}
          {config.showDayProgress ? (
            <span className={cn('shrink-0 font-mono tabular-nums', accent.text)}>{formatted.dayProgress.toFixed(0)}%</span>
          ) : null}
        </div>
      </div>
    );
  }

  if (config.themePreset === 'terminal-hud') {
    const blocks = compact ? 10 : 18;
    const filled = Math.round((formatted.dayProgress / 100) * blocks);
    const asciiBar = `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, blocks - filled))}`;
    return (
      <div className={cn('flex h-full w-full flex-col justify-center gap-2 font-mono', compact ? 'p-3 text-xs' : 'px-6 py-4')}>
        <div className="flex items-center gap-1.5 truncate text-[11px] opacity-70">
          <span className={accent.text}>{formatted.tzLabel}</span>
          <span>›</span>
          <span className="truncate">{t.clock.terminalCmd}</span>
        </div>
        <div className={cn('flex flex-wrap items-baseline gap-2 font-semibold tabular-nums', compact ? 'text-2xl' : 'text-4xl sm:text-5xl')}>
          <span className={accent.text}>[</span>
          <span>
            {formatted.hours}:{formatted.minutes}
            {config.showSeconds ? `:${formatted.seconds}` : ''}
          </span>
          {!config.use24Hour && formatted.dayPeriod ? <span className="text-sm opacity-70">{formatted.dayPeriod}</span> : null}
          <span className={accent.text}>]</span>
        </div>
        {config.showDate ? <div className="truncate text-xs opacity-80">{formatted.dateText} · {dayText}</div> : null}
        {config.showDayProgress ? (
          <div className={cn('truncate text-[11px] tabular-nums', accent.text)}>[{asciiBar}] {formatted.dayProgress.toFixed(1)}%</div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn('flex h-full w-full flex-col justify-center gap-2', compact ? 'p-3' : 'px-6 py-4')}>
      <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', accent.dot)} />
          <span className="truncate">{config.label || formatted.tzLabel}</span>
        </span>
        {!compact ? <span className="shrink-0 tabular-nums">{dayText} · {formatted.tzLabel}</span> : null}
      </div>
      <div className="flex items-baseline justify-center gap-1 font-mono tabular-nums tracking-tight">
        <span className={cn('font-semibold leading-none', compact ? 'text-3xl' : 'text-5xl sm:text-6xl lg:text-7xl')}>
          {formatted.hours}
        </span>
        <span className={cn('animate-cyber-colon font-light leading-none', accent.text, compact ? 'text-2xl' : 'text-4xl sm:text-5xl lg:text-6xl')}>
          :
        </span>
        <span className={cn('font-semibold leading-none', compact ? 'text-3xl' : 'text-5xl sm:text-6xl lg:text-7xl')}>
          {formatted.minutes}
        </span>
        {config.showSeconds ? (
          <span className={cn('ml-1 font-medium leading-none opacity-80', accent.text, compact ? 'text-lg' : 'text-2xl sm:text-3xl')}>
            {formatted.seconds}
          </span>
        ) : null}
        {!config.use24Hour && formatted.dayPeriod ? <span className="ml-1 text-xs font-medium opacity-75">{formatted.dayPeriod}</span> : null}
      </div>
      {config.showDate ? (
        <div className={cn('truncate text-center tracking-wide opacity-85', compact ? 'text-[11px]' : 'text-xs sm:text-sm')}>
          {formatted.dateText}
        </div>
      ) : null}
      {config.showDayProgress ? (
        <DayProgress value={formatted.dayProgress} accentHex={accent.hex} label={t.clock.dayCycleLabel} className="mt-1" />
      ) : null}
    </div>
  );
}
