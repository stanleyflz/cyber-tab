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
import type { CalendarConfig } from './schema';

const WEEKDAYS_MON_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAYS_SUN_ZH = ['日', '一', '二', '三', '四', '五', '六'];
const WEEKDAYS_MON_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WEEKDAYS_SUN_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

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

  const [today, setToday] = useState(() => new Date());
  const [cursorMonth, setCursorMonth] = useState(() => startOfMonth(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const showTodayCard =
    config.viewMode === 'today' ||
    (config.viewMode === 'auto' && (embedded || (gridSize.w <= 2 && gridSize.h <= 2)));

  const weekStartsOn: 0 | 1 = config.weekStartsOnMonday ? 1 : 0;

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorMonth), { weekStartsOn });
    const end = endOfWeek(endOfMonth(cursorMonth), { weekStartsOn });
    return eachDayOfInterval({ start, end });
  }, [cursorMonth, weekStartsOn]);

  const weekdayLabels = isZh
    ? config.weekStartsOnMonday
      ? WEEKDAYS_MON_ZH
      : WEEKDAYS_SUN_ZH
    : config.weekStartsOnMonday
      ? WEEKDAYS_MON_EN
      : WEEKDAYS_SUN_EN;

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
        year: 'numeric',
        month: 'short',
      }).format(cursorMonth),
    [cursorMonth, isZh],
  );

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
      <div className="flex h-full w-full flex-col items-center justify-between overflow-hidden p-3.5 text-center">
        <div className="w-full truncate text-[11px] font-medium opacity-75">{monthShort}</div>
        <div
          style={{ color: accent.hex }}
          className="font-mono text-5xl font-bold leading-none tabular-nums tracking-tight sm:text-6xl"
        >
          {today.getDate()}
        </div>
        <div className="space-y-0.5">
          <div className="text-xs font-semibold">{weekdayFull}</div>
          <div className="font-mono text-[10px] opacity-65">
            {isZh ? `第 ${isoWeek} 周 · 第 ${dayOfYear} 天` : `W${isoWeek} · Day ${dayOfYear}`}
          </div>
        </div>
      </div>
    );
  }

  const isViewingCurrentMonth = isSameMonth(cursorMonth, today);

  return (
    <div className="flex h-full w-full min-w-0 flex-col justify-between overflow-hidden p-3.5 sm:p-4">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold tracking-wide sm:text-sm">
          {monthTitle}
        </span>

        <div className="flex shrink-0 items-center gap-0.5">
          {!isViewingCurrentMonth ? (
            <button
              type="button"
              onClick={() => setCursorMonth(startOfMonth(new Date()))}
              title={isZh ? '回到今天' : 'Back to Today'}
              aria-label={isZh ? '回到今天' : 'Back to Today'}
              className={cn(
                'mr-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors',
                isLight
                  ? [accent.lightBgSoft, accent.lightText]
                  : [accent.bgSoft, accent.text],
              )}
            >
              <RotateCcw className="inline h-3 w-3" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setCursorMonth((m) => addMonths(m, -1))}
            aria-label={isZh ? '上个月' : 'Previous month'}
            className="rounded-md p-1 opacity-70 transition-opacity hover:bg-current/10 hover:opacity-100"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCursorMonth((m) => addMonths(m, 1))}
            aria-label={isZh ? '下个月' : 'Next month'}
            className="rounded-md p-1 opacity-70 transition-opacity hover:bg-current/10 hover:opacity-100"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-7 text-center text-[10px] font-medium opacity-60">
        {weekdayLabels.map((label) => (
          <span key={label} className="py-0.5">
            {label}
          </span>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-7 items-center text-center font-mono text-[11px] tabular-nums">
        {days.map((day) => {
          const inMonth = isSameMonth(day, cursorMonth);
          const isToday = isSameDay(day, today);
          const weekend = config.highlightWeekends && isWeekend(day);
          return (
            <div key={day.toISOString()} className="flex items-center justify-center py-0.5">
              <span
                style={
                  isToday
                    ? {
                        backgroundColor: accent.hex,
                        color: '#0f172a',
                      }
                    : undefined
                }
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full leading-none transition-colors',
                  isToday && 'font-bold shadow-sm',
                  !isToday && !inMonth && 'opacity-25',
                  !isToday &&
                    inMonth &&
                    weekend &&
                    (isLight ? accent.lightText : accent.text),
                )}
              >
                {day.getDate()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
