import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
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
import type { WeatherConfig, WeatherUnit } from './schema';

export interface DailyForecastItem {
  date: string;
  code: number;
  tempMax: number;
  tempMin: number;
}

export interface WeatherSnapshot {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  daily: DailyForecastItem[];
}

export function resolveWeatherVisual(
  code: number,
  locale: Locale,
): { icon: LucideIcon; label: string; colorClass: string } {
  const isZh = locale === 'zh';
  if (code === 0) {
    return { icon: Sun, label: isZh ? '晴朗' : 'Clear', colorClass: 'text-amber-300' };
  }
  if (code === 1 || code === 2) {
    return { icon: CloudSun, label: isZh ? '多云' : 'Partly Cloudy', colorClass: 'text-amber-200' };
  }
  if (code === 3) {
    return { icon: Cloud, label: isZh ? '阴天' : 'Overcast', colorClass: 'text-slate-300' };
  }
  if (code === 45 || code === 48) {
    return { icon: CloudFog, label: isZh ? '雾霾' : 'Fog', colorClass: 'text-slate-300' };
  }
  if (code >= 51 && code <= 57) {
    return { icon: CloudDrizzle, label: isZh ? '细雨' : 'Drizzle', colorClass: 'text-sky-300' };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { icon: CloudRain, label: isZh ? '降雨' : 'Rain', colorClass: 'text-sky-300' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { icon: CloudSnow, label: isZh ? '降雪' : 'Snow', colorClass: 'text-cyan-200' };
  }
  if (code >= 95) {
    return {
      icon: CloudLightning,
      label: isZh ? '雷暴' : 'Thunderstorm',
      colorClass: 'text-violet-300',
    };
  }
  return { icon: CloudSun, label: isZh ? '多云' : 'Cloudy', colorClass: 'text-sky-200' };
}

export async function fetchOpenMeteoWeather(
  latitude: number,
  longitude: number,
  unit: WeatherUnit,
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    temperature_unit: unit,
    timezone: 'auto',
    forecast_days: '5',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const raw = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      apparent_temperature?: number;
      relative_humidity_2m?: number;
      wind_speed_10m?: number;
      weather_code?: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
    };
  };

  const times = raw.daily?.time ?? [];
  const codes = raw.daily?.weather_code ?? [];
  const maxes = raw.daily?.temperature_2m_max ?? [];
  const mins = raw.daily?.temperature_2m_min ?? [];

  const daily: DailyForecastItem[] = times.map((date, idx) => ({
    date,
    code: codes[idx] ?? 0,
    tempMax: Math.round(maxes[idx] ?? 0),
    tempMin: Math.round(mins[idx] ?? 0),
  }));

  return {
    temperature: Math.round(raw.current?.temperature_2m ?? 0),
    apparentTemperature: Math.round(raw.current?.apparent_temperature ?? 0),
    humidity: Math.round(raw.current?.relative_humidity_2m ?? 0),
    windSpeed: Math.round(raw.current?.wind_speed_10m ?? 0),
    weatherCode: raw.current?.weather_code ?? 0,
    daily,
  };
}

function formatShortWeekday(dateStr: string, locale: Locale, index: number): string {
  if (index === 0) {
    return locale === 'zh' ? '今天' : 'Today';
  }
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const localDate = new Date(y, (m || 1) - 1, d || 1);
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
      weekday: 'short',
    }).format(localDate);
  } catch {
    return dateStr.slice(5);
  }
}

export function WeatherWidget({
  config,
  accentColor,
  glassMode,
  locale,
  embedded,
  gridSize,
}: WidgetRenderProps<WeatherConfig>) {
  const isZh = locale === 'zh';
  const accent = ACCENT_PALETTES[accentColor];
  const isLight = glassMode === 'light-frost';
  const unitSymbol = config.unit === 'fahrenheit' ? '°F' : '°C';
  const isCompact = embedded || gridSize.w <= 2;

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    ['open-meteo', config.latitude, config.longitude, config.unit],
    async ([, lat, lon, unit]) => fetchOpenMeteoWeather(lat, lon, unit),
    {
      refreshInterval: config.refreshIntervalMin * 60 * 1000,
      revalidateOnFocus: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    },
  );

  const currentVisual = resolveWeatherVisual(data?.weatherCode ?? 0, locale);
  const CurrentIcon = currentVisual.icon;
  const todayRange = data?.daily[0];
  const forecastSlice = (data?.daily ?? []).slice(1, gridSize.w >= 5 ? 5 : 4);

  return (
    <div className="flex h-full w-full min-w-0 flex-col justify-between overflow-hidden p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <MapPin className={cn('h-3.5 w-3.5 shrink-0', isLight ? accent.lightText : accent.text)} />
          <span className="truncate text-xs font-semibold">{config.cityName}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-[11px] opacity-75">{data ? currentVisual.label : ''}</span>
          <button
            type="button"
            onClick={() => void mutate()}
            title={isZh ? '刷新天气' : 'Refresh weather'}
            aria-label={isZh ? '刷新天气' : 'Refresh weather'}
            className={cn(
              'rounded-md p-1 opacity-65 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2',
              accent.ring,
            )}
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
          <span className="text-xs opacity-75">
            {isZh ? '天气加载失败，点击重试' : 'Weather unavailable'}
          </span>
          <button
            type="button"
            onClick={() => void mutate()}
            className={cn(
              'rounded-lg border px-2.5 py-1 text-[11px] font-medium',
              isLight ? accent.lightPrimaryBtn : accent.primaryBtn,
            )}
          >
            {isZh ? '重试' : 'Retry'}
          </button>
        </div>
      ) : data ? (
        <div
          className={cn(
            'flex min-h-0 flex-1 items-center justify-between gap-3',
            isCompact ? 'pt-1' : 'pt-1.5',
          )}
        >
          <div className="flex min-w-0 flex-col justify-center gap-1">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'font-mono font-semibold leading-none tabular-nums tracking-tight',
                  isCompact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl',
                )}
              >
                {data.temperature}°
              </span>
              <CurrentIcon
                className={cn(
                  'shrink-0',
                  isCompact ? 'h-7 w-7' : 'h-9 w-9',
                  isLight ? accent.lightText : currentVisual.colorClass,
                )}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] opacity-80">
              {todayRange ? (
                <span className="font-mono tabular-nums">
                  {isZh
                    ? `最高 ${todayRange.tempMax}° 最低 ${todayRange.tempMin}°`
                    : `H:${todayRange.tempMax}° L:${todayRange.tempMin}°`}
                </span>
              ) : null}
              {!isCompact ? (
                <>
                  <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                    <Droplets className="h-3 w-3 opacity-75" />
                    {data.humidity}%
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                    <Wind className="h-3 w-3 opacity-75" />
                    {data.windSpeed}km/h
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {!isCompact && config.showForecast && forecastSlice.length > 0 ? (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              {forecastSlice.map((day, idx) => {
                const dayVis = resolveWeatherVisual(day.code, locale);
                const DayIcon = dayVis.icon;
                return (
                  <div
                    key={day.date}
                    className={cn(
                      'flex w-14 flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center',
                      isLight
                        ? 'border-slate-900/10 bg-slate-900/[0.04]'
                        : 'border-white/10 bg-white/[0.05]',
                    )}
                  >
                    <span className="w-full truncate text-[10px] opacity-75">
                      {formatShortWeekday(day.date, locale, idx + 1)}
                    </span>
                    <DayIcon
                      className={cn(
                        'h-4 w-4',
                        isLight ? accent.lightText : dayVis.colorClass,
                      )}
                    />
                    <span className="font-mono text-[10px] tabular-nums opacity-85">
                      {day.tempMax}°/{day.tempMin}°
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {isCompact && data ? (
        <div className="flex items-center justify-between text-[10px] opacity-70">
          <span>
            {isZh ? '体感' : 'Feels'} {data.apparentTemperature}
            {unitSymbol}
          </span>
          <span className="font-mono tabular-nums">{data.humidity}% RH</span>
        </div>
      ) : null}
    </div>
  );
}
