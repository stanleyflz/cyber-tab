import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  getDayOfYear,
  getISOWeek,
  isSameDay,
  isSameMonth,
  isWeekend,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { WidgetRenderProps } from '@/core/registry';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import {
  getCalendarDayInfo,
  getPrimaryCalendarLabel,
  localizeCalendarName,
  toLocalDateKey,
} from './calendarData';
import { CalendarDayDetails } from './CalendarDayDetails';
import type { CalendarConfig } from './schema';

const WEEKDAYS_MON_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAYS_SUN_ZH = ['日', '一', '二', '三', '四', '五', '六'];
const WEEKDAYS_MON_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WEEKDAYS_SUN_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

export function CalendarWidget({
  config,
  accentColor,
  glassMode,
  locale,
  embedded,
  gridSize,
}: WidgetRenderProps<CalendarConfig>) {
  const isZh = locale === 'zh';
  const accent = ACCENT_PALETTES[accentColor];
  const isLight = glassMode === 'light-frost';
  const accentText = isLight ? accent.lightText : accent.text;
  const isPaper = config.themePreset === 'paper-calendar';
  const isInk = config.themePreset === 'compact-ink';
  const [today, setToday] = useState(() => new Date());
  const [cursorMonth, setCursorMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const showTodayCard =
    config.viewMode === 'today' ||
    (config.viewMode === 'auto' && (embedded || (gridSize.w <= 2 && gridSize.h <= 2)));
  const showWideDetails = !embedded && gridSize.w >= 5 && gridSize.h >= 4;
  const weekStartsOn: 0 | 1 = config.weekStartsOnMonday ? 1 : 0;
  const todayKey = toLocalDateKey(today);
  const todayInfo = useMemo(
    () => getCalendarDayInfo(today, config.showAlmanac),
    [todayKey, config.showAlmanac],
  );

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorMonth), { weekStartsOn });
    const end = endOfWeek(endOfMonth(cursorMonth), { weekStartsOn });
    return eachDayOfInterval({ start, end });
  }, [cursorMonth, weekStartsOn]);

  const dayInfoByKey = useMemo(
    () => new Map(days.map((day) => [toLocalDateKey(day), getCalendarDayInfo(day, config.showAlmanac)])),
    [days, config.showAlmanac],
  );

  const weekdayLabels = isZh
    ? config.weekStartsOnMonday
      ? WEEKDAYS_MON_ZH
      : WEEKDAYS_SUN_ZH
    : config.weekStartsOnMonday
      ? WEEKDAYS_MON_EN
      : WEEKDAYS_SUN_EN;
  const monthTitle = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
  }).format(cursorMonth);
  const displayOptions = config;
  const todayPrimaryLabel = getPrimaryCalendarLabel(todayInfo, displayOptions);

  if (showTodayCard) {
    const weekdayFull = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
      weekday: 'long',
    }).format(today);
    const monthShort = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'short',
    }).format(today);
    const isoWeek = getISOWeek(today);
    const dayOfYear = getDayOfYear(today);
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-between overflow-hidden p-3.5 text-center',
          isPaper && 'bg-amber-100/[0.04] font-serif',
          isInk && 'p-2.5 font-mono',
        )}
      >
        <div className="w-full truncate text-[11px] font-medium opacity-75">{monthShort}</div>
        <div
          style={{ color: accent.hex }}
          className={cn('font-mono text-5xl font-bold leading-none tabular-nums tracking-tight', !isInk && 'sm:text-6xl')}
        >
          {today.getDate()}
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-semibold">{weekdayFull}</div>
          {todayPrimaryLabel ? (
            <div className={cn('truncate px-1 text-[10px]', accentText)}>
              {todayPrimaryLabel === todayInfo.lunarText && !isZh
                ? `Lunar ${todayInfo.lunarMonth}/${todayInfo.lunarDay}`
                : localizeCalendarName(todayPrimaryLabel, locale)}
            </div>
          ) : null}
          <div className="font-mono text-[9px] opacity-55">
            {isZh ? `第 ${isoWeek} 周 · 第 ${dayOfYear} 天` : `W${isoWeek} · Day ${dayOfYear}`}
          </div>
        </div>
      </div>
    );
  }

  const selectedInfo = selectedDate ? dayInfoByKey.get(toLocalDateKey(selectedDate)) : undefined;
  if (selectedDate && selectedInfo && !showWideDetails) {
    return (
      <div className={cn('h-full w-full overflow-hidden p-3.5', isPaper && 'bg-amber-100/[0.04] font-serif', isInk && 'p-2.5 font-mono')}>
        <CalendarDayDetails
          date={selectedDate}
          info={selectedInfo}
          config={config}
          locale={locale}
          accentHex={accent.hex}
          accentText={accentText}
          onBack={() => setSelectedDate(null)}
        />
      </div>
    );
  }

  const goToMonth = (delta: number) => {
    const next = addMonths(cursorMonth, delta);
    if (next.getFullYear() < MIN_YEAR || next.getFullYear() > MAX_YEAR) return;
    setCursorMonth(next);
    setSelectedDate(null);
  };
  const goToToday = () => {
    setCursorMonth(startOfMonth(new Date()));
    setSelectedDate(null);
  };
  const isViewingCurrentMonth = isSameMonth(cursorMonth, today);

  const monthView = (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <span className={cn('truncate text-xs font-semibold tracking-wide', !isInk && 'sm:text-sm')}>
          {monthTitle}
        </span>
        <div className="flex shrink-0 items-center gap-0.5">
          {!isViewingCurrentMonth ? (
            <button
              type="button"
              onClick={goToToday}
              title={isZh ? '回到今天' : 'Back to Today'}
              aria-label={isZh ? '回到今天' : 'Back to Today'}
              className={cn('mr-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors', isLight ? [accent.lightBgSoft, accent.lightText] : [accent.bgSoft, accent.text])}
            >
              <RotateCcw className="inline h-3 w-3" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => goToMonth(-1)}
            disabled={cursorMonth.getFullYear() <= MIN_YEAR}
            aria-label={isZh ? '上个月' : 'Previous month'}
            className="rounded-md p-1 opacity-70 transition-opacity hover:bg-current/10 hover:opacity-100 disabled:opacity-20"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goToMonth(1)}
            disabled={cursorMonth.getFullYear() >= MAX_YEAR}
            aria-label={isZh ? '下个月' : 'Next month'}
            className="rounded-md p-1 opacity-70 transition-opacity hover:bg-current/10 hover:opacity-100 disabled:opacity-20"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-7 text-center text-[10px] font-medium opacity-60">
        {weekdayLabels.map((label) => (
          <span key={label} className="py-0.5">{label}</span>
        ))}
      </div>

      <div className={cn('grid min-h-0 flex-1 grid-cols-7 text-center', isPaper && 'gap-0.5', isInk && 'font-mono')}>
        {days.map((day) => {
          const dateKey = toLocalDateKey(day);
          const info = dayInfoByKey.get(dateKey)!;
          const inMonth = isSameMonth(day, cursorMonth);
          const isToday = isSameDay(day, today);
          const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
          const adjustedWorkday = info.holiday.status === 'adjusted-workday';
          const weekend = config.highlightWeekends && isWeekend(day) && !adjustedWorkday;
          const primaryLabel = getPrimaryCalendarLabel(info, displayOptions);
          const localizedLabel =
            primaryLabel === info.lunarText && !isZh
              ? `L${info.lunarMonth}/${info.lunarDay}`
              : localizeCalendarName(primaryLabel, locale);
          const statusLabel = adjustedWorkday ? (isZh ? '班' : 'W') : info.holiday.status === 'statutory-rest' ? (isZh ? '休' : 'R') : '';
          return (
            <div key={dateKey} className="flex min-h-0 items-stretch justify-center">
              <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`${dateKey}${localizedLabel ? ` ${localizedLabel}` : ''}`}
                onClick={() => setSelectedDate(day)}
                style={{
                  backgroundColor: isToday ? accent.hex : isSelected ? `${accent.hex}18` : undefined,
                  color: isToday ? '#0f172a' : undefined,
                  borderColor: isSelected && !isToday ? accent.hex : undefined,
                }}
                className={cn(
                  'relative flex h-full min-h-0 w-full min-w-0 flex-col items-center justify-center overflow-hidden border border-transparent px-0.5 py-0.5 leading-none transition-colors',
                  isPaper ? 'rounded-md' : 'rounded-lg',
                  !isToday && !isSelected && 'hover:bg-current/[0.07]',
                  isToday && 'font-bold shadow-sm',
                  !isToday && !inMonth && 'opacity-25',
                  !isToday && inMonth && weekend && accentText,
                  !isToday && adjustedWorkday && 'opacity-60',
                )}
              >
                <span className="shrink-0 font-mono text-[11px] tabular-nums">{day.getDate()}</span>
                {gridSize.h > 2 && localizedLabel ? (
                  <span className={cn('mt-0.5 w-full truncate text-[8px] leading-none', isToday ? 'opacity-80' : 'opacity-60')}>
                    {localizedLabel}
                  </span>
                ) : null}
                {config.showHolidays && statusLabel && gridSize.h > 2 ? (
                  <span className={cn('absolute right-0 top-0 text-[7px] leading-none', isToday ? 'opacity-75' : accentText)}>
                    {statusLabel}
                  </span>
                ) : null}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        'flex h-full w-full min-w-0 overflow-hidden',
        isPaper ? 'bg-amber-100/[0.04] p-3 font-serif' : isInk ? 'p-2 font-mono' : 'p-3.5 sm:p-4',
      )}
    >
      {monthView}
      {selectedDate && selectedInfo && showWideDetails ? (
        <aside className="ml-3 h-full w-36 shrink-0 border-l border-current/10 pl-3">
          <CalendarDayDetails
            date={selectedDate}
            info={selectedInfo}
            config={config}
            locale={locale}
            accentHex={accent.hex}
            accentText={accentText}
            onBack={() => setSelectedDate(null)}
          />
        </aside>
      ) : null}
    </div>
  );
}
