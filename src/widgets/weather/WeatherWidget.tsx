import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  LocateFixed,
  type LucideIcon,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import useSWR from 'swr';
import type { WidgetRenderProps } from '@/core/registry';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
import type { Locale } from '@/types/schema';
import { AUTO_LOCATION_CITY_NAME, type WeatherConfig } from './schema';
import {
  fetchOpenMeteoWeather,
  type DailyForecastItem,
} from './weatherApi';

export function resolveWeatherVisual(
  code: number,
  locale: Locale,
): { icon: LucideIcon; label: string; colorClass: string } {
  const isZh = locale === 'zh';
  if (code === 0) return { icon: Sun, label: isZh ? '晴朗' : 'Clear', colorClass: 'text-amber-300' };
  if (code === 1 || code === 2) return { icon: CloudSun, label: isZh ? '多云' : 'Partly Cloudy', colorClass: 'text-amber-200' };
  if (code === 3) return { icon: Cloud, label: isZh ? '阴天' : 'Overcast', colorClass: 'text-slate-300' };
  if (code === 45 || code === 48) return { icon: CloudFog, label: isZh ? '雾霾' : 'Fog', colorClass: 'text-slate-300' };
  if (code >= 51 && code <= 57) return { icon: CloudDrizzle, label: isZh ? '细雨' : 'Drizzle', colorClass: 'text-sky-300' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { icon: CloudRain, label: isZh ? '降雨' : 'Rain', colorClass: 'text-sky-300' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { icon: CloudSnow, label: isZh ? '降雪' : 'Snow', colorClass: 'text-cyan-200' };
  }
  if (code >= 95) return { icon: CloudLightning, label: isZh ? '雷暴' : 'Thunderstorm', colorClass: 'text-violet-300' };
  return { icon: CloudSun, label: isZh ? '多云' : 'Cloudy', colorClass: 'text-sky-200' };
}

function formatShortWeekday(dateStr: string, locale: Locale): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const localDate = new Date(year, (month || 1) - 1, day || 1);
  if (Number.isNaN(localDate.getTime())) return dateStr.slice(5);
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    weekday: 'short',
  }).format(localDate);
}

function ForecastCards({
  days,
  locale,
  isLight,
  accentText,
  fill,
}: {
  days: DailyForecastItem[];
  locale: Locale;
  isLight: boolean;
  accentText: string;
  fill?: boolean;
}) {
  return (
    <div className={cn(fill ? 'grid min-h-0 flex-1 grid-cols-4 gap-1.5' : 'flex shrink-0 items-center gap-2')}>
      {days.map((day) => {
        const visual = resolveWeatherVisual(day.code, locale);
        const DayIcon = visual.icon;
        return (
          <div
            key={day.date}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center',
              fill ? 'min-w-0' : 'w-14',
              isLight ? 'border-slate-900/10 bg-slate-900/[0.04]' : 'border-white/10 bg-white/[0.05]',
            )}
          >
            <span className="w-full truncate text-[10px] opacity-75">{formatShortWeekday(day.date, locale)}</span>
            <DayIcon className={cn('h-4 w-4 shrink-0', isLight ? accentText : visual.colorClass)} />
            <span className="font-mono text-[10px] tabular-nums opacity-85">{day.tempMax}°/{day.tempMin}°</span>
          </div>
        );
      })}
    </div>
  );
}

export function WeatherWidget({
  config,
  accentColor,
  glassMode,
  locale,
  embedded,
  isMobile,
  gridSize,
}: WidgetRenderProps<WeatherConfig>) {
  const isZh = locale === 'zh';
  const accent = ACCENT_PALETTES[accentColor];
  const isLight = glassMode === 'light-frost';
  const accentText = isLight ? accent.lightText : accent.text;
  const isCompact = embedded || gridSize.w <= 2;
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    ['open-meteo', config.latitude, config.longitude, config.unit],
    async ([, latitude, longitude, unit]) => fetchOpenMeteoWeather(latitude, longitude, unit),
    {
      refreshInterval: config.refreshIntervalMin * 60 * 1000,
      revalidateOnFocus: false,
      keepPreviousData: false,
      shouldRetryOnError: false,
    },
  );

  const currentVisual = resolveWeatherVisual(data?.weatherCode ?? 0, locale);
  const CurrentIcon = currentVisual.icon;
  const todayRange = data?.daily[0];
  const forecastDays = (data?.daily ?? []).slice(1, gridSize.w >= 5 ? 5 : 4);
  const displayCity =
    config.locationMode === 'auto' || config.cityName === AUTO_LOCATION_CITY_NAME
      ? isZh
        ? '当前位置'
        : 'Current location'
      : config.cityName;
  const LocationIcon = config.locationMode === 'auto' ? LocateFixed : MapPin;

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden p-3.5 sm:p-4">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <LocationIcon className={cn('h-3.5 w-3.5 shrink-0', accentText)} />
          <span className="truncate text-xs font-semibold">{displayCity}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="max-w-20 truncate text-[11px] opacity-75">{data ? currentVisual.label : ''}</span>
          <button
            type="button"
            onClick={() => void mutate()}
            title={isZh ? '刷新天气' : 'Refresh weather'}
            aria-label={isZh ? '刷新天气' : 'Refresh weather'}
            className={cn('rounded-md p-1 opacity-65 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2', accent.ring)}
          >
            <RefreshCw className={cn('h-3 w-3', isValidating && 'animate-spin')} />
          </button>
        </div>
      </div>

      {isLoading && !data ? (
        <div className="flex flex-1 items-center justify-between gap-4 py-2">
          <div className="h-10 w-24 animate-pulse rounded-xl bg-current/10" />
          <div className="h-10 w-10 animate-pulse rounded-full bg-current/10" />
        </div>
      ) : error && !data ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
          <span className="text-xs opacity-75">{isZh ? '天气加载失败，点击重试' : 'Weather unavailable'}</span>
          <button
            type="button"
            onClick={() => void mutate()}
            className={cn('rounded-lg border px-2.5 py-1 text-[11px] font-medium', isLight ? accent.lightPrimaryBtn : accent.primaryBtn)}
          >
            {isZh ? '重试' : 'Retry'}
          </button>
        </div>
      ) : data && config.themePreset === 'forecast-focus' && config.showForecast && forecastDays.length > 0 ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 pt-2">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <CurrentIcon className={cn('h-8 w-8 shrink-0', isLight ? accentText : currentVisual.colorClass)} />
              <span className="font-mono text-3xl font-semibold leading-none tabular-nums">{data.temperature}°</span>
            </div>
            <div className="text-right text-[10px] opacity-75">
              {todayRange ? <div className="font-mono tabular-nums">H {todayRange.tempMax}° · L {todayRange.tempMin}°</div> : null}
              <div>{isZh ? '体感' : 'Feels'} {data.apparentTemperature}° · {data.humidity}%</div>
            </div>
          </div>
          <ForecastCards days={forecastDays} locale={locale} isLight={isLight} accentText={accentText} fill />
        </div>
      ) : data && config.themePreset === 'current-compact' ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 pt-1 text-center">
          <CurrentIcon className={cn(isCompact ? 'h-8 w-8' : 'h-11 w-11', isLight ? accentText : currentVisual.colorClass)} />
          <div className={cn('font-mono font-semibold leading-none tabular-nums tracking-tight', isCompact ? 'text-4xl' : 'text-5xl')}>
            {data.temperature}°
          </div>
          <div className="text-[11px] opacity-80">{currentVisual.label}</div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 text-[10px] opacity-70">
            <span>{isZh ? '体感' : 'Feels'} {data.apparentTemperature}°</span>
            {todayRange ? <span>H {todayRange.tempMax}° / L {todayRange.tempMin}°</span> : null}
            <span>{data.humidity}% RH</span>
          </div>
        </div>
      ) : data ? (
        <>
          <div className={cn('flex min-h-0 flex-1 items-center justify-between gap-3', isCompact ? 'pt-1' : 'pt-1.5')}>
            <div className="flex min-w-0 flex-col justify-center gap-1">
              <div className="flex items-center gap-2.5">
                <span className={cn('font-mono font-semibold leading-none tabular-nums tracking-tight', isCompact ? 'text-3xl' : 'text-4xl sm:text-5xl')}>
                  {data.temperature}°
                </span>
                <CurrentIcon className={cn('shrink-0', isCompact ? 'h-7 w-7' : 'h-9 w-9', isLight ? accentText : currentVisual.colorClass)} />
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] opacity-80">
                {todayRange ? (
                  <span className="font-mono tabular-nums">
                    {isZh ? `最高 ${todayRange.tempMax}° 最低 ${todayRange.tempMin}°` : `H:${todayRange.tempMax}° L:${todayRange.tempMin}°`}
                  </span>
                ) : null}
                {!isCompact ? (
                  <>
                    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums"><Droplets className="h-3 w-3 opacity-75" />{data.humidity}%</span>
                    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums"><Wind className="h-3 w-3 opacity-75" />{data.windSpeed}km/h</span>
                  </>
                ) : null}
              </div>
            </div>
            {!isCompact && !isMobile && config.showForecast && forecastDays.length > 0 ? (
              <ForecastCards days={forecastDays} locale={locale} isLight={isLight} accentText={accentText} />
            ) : null}
          </div>
          {isCompact ? (
            <div className="flex items-center justify-between text-[10px] opacity-70">
              <span>{isZh ? '体感' : 'Feels'} {data.apparentTemperature}°</span>
              <span className="font-mono tabular-nums">{data.humidity}% RH</span>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
