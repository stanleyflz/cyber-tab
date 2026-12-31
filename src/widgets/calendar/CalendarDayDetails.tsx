import { ArrowLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { localizeCalendarName, type CalendarDayInfo } from './calendarData';
import type { CalendarConfig } from './schema';

export function CalendarDayDetails({
  date,
  info,
  config,
  locale,
  accentHex,
  accentText,
  onBack,
}: {
  date: Date;
  info: CalendarDayInfo;
  config: CalendarConfig;
  locale: 'zh' | 'en';
  accentHex: string;
  accentText: string;
  onBack?: () => void;
}) {
  const isZh = locale === 'zh';
  const fullDate = new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(date);
  const lunarText = isZh
    ? `${info.lunarFullText} · ${info.zodiac}年`
    : `Lunar ${info.lunarMonth}/${info.lunarDay} · ${info.ganZhi}`;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="mb-2 flex shrink-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-2xl font-semibold leading-none tabular-nums" style={{ color: accentHex }}>
            {date.getDate()}
          </div>
          <div className="mt-1 text-[10px] leading-snug opacity-70">{fullDate}</div>
        </div>
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={isZh ? '返回月历' : 'Back to month'}
            className="rounded-md p-1 opacity-70 transition-opacity hover:bg-current/10 hover:opacity-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <ScrollArea className="min-h-0 flex-1 pr-1">
        <div className="space-y-2 text-[10px] leading-relaxed">
          {config.showLunar ? (
            <div>
              <div className="opacity-55">{isZh ? '农历' : 'Lunar date'}</div>
              <div className="mt-0.5">{lunarText}</div>
            </div>
          ) : null}

          {config.showHolidays && !info.holiday.available ? (
            <div className="rounded-lg bg-current/[0.05] px-2 py-1.5 opacity-65">
              {isZh ? '本年度放假安排暂未收录' : 'No official holiday arrangement for this year'}
            </div>
          ) : null}
          {config.showHolidays && info.holiday.name ? (
            <div className="flex items-start gap-1.5">
              <span
                className={cn('mt-0.5 rounded px-1 py-0.5 text-[9px] leading-none', accentText)}
                style={{ backgroundColor: `${accentHex}22` }}
              >
                {info.holiday.status === 'adjusted-workday' ? (isZh ? '班' : 'W') : isZh ? '休' : 'R'}
              </span>
              <span>{localizeCalendarName(info.holiday.name, locale)}</span>
            </div>
          ) : null}

          {config.showTraditionalFestivals && info.traditionalFestivals.length > 0 ? (
            <div>
              <div className="opacity-55">{isZh ? '传统节日' : 'Traditional festival'}</div>
              <div className="mt-0.5">
                {info.traditionalFestivals.map((name) => localizeCalendarName(name, locale)).join(' · ')}
              </div>
            </div>
          ) : null}

          {config.showSolarTerms && info.solarTerm ? (
            <div>
              <div className="opacity-55">{isZh ? '节气' : 'Solar term'}</div>
              <div className={cn('mt-0.5', accentText)}>{localizeCalendarName(info.solarTerm, locale)}</div>
            </div>
          ) : null}

          {config.showAlmanac ? (
            <>
              <div>
                <div className="opacity-55">{isZh ? '宜' : 'Favorable'}</div>
                <div className="mt-0.5">{info.yi.join(' · ') || (isZh ? '无' : 'None')}</div>
              </div>
              <div>
                <div className="opacity-55">{isZh ? '忌' : 'Unfavorable'}</div>
                <div className="mt-0.5">{info.ji.join(' · ') || (isZh ? '无' : 'None')}</div>
              </div>
              <p className="border-t border-current/10 pt-2 text-[9px] leading-snug opacity-45">
                {isZh
                  ? '传统黄历参考，算法生成，仅供民俗参考'
                  : 'Algorithmic traditional almanac for cultural reference only'}
              </p>
            </>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
