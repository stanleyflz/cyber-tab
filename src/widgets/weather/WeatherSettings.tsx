import { Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { WidgetConfigPanelProps } from '@/core/registry';
import { cn } from '@/lib/utils';
import {
  AUTO_LOCATION_CITY_NAME,
  WEATHER_CITY_PRESETS,
  type WeatherConfig,
  type WeatherThemePreset,
  type WeatherUnit,
} from './schema';
import { searchOpenMeteoCities, type GeocodingHit } from './weatherApi';
import {
  requestCurrentLocation,
  WeatherLocationError,
  type WeatherLocationErrorCode,
} from './weatherLocation';

type LocationStatus = 'success' | WeatherLocationErrorCode | null;

export function WeatherSettings({
  config,
  locale,
  onChange,
}: WidgetConfigPanelProps<WeatherConfig>) {
  const isZh = locale === 'zh';
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodingHit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>(null);
  const searchRequestRef = useRef(0);

  const handleSearchCity = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const requestId = ++searchRequestRef.current;
    setSearching(true);
    setSearchError(null);
    try {
      const hits = await searchOpenMeteoCities(trimmed, locale);
      if (requestId !== searchRequestRef.current) return;
      setResults(hits);
      if (hits.length === 0) {
        setSearchError(isZh ? '未找到匹配城市' : 'No matching city found');
      }
    } catch {
      if (requestId === searchRequestRef.current) {
        setSearchError(isZh ? '城市检索失败，请稍后重试' : 'City search failed');
      }
    } finally {
      if (requestId === searchRequestRef.current) setSearching(false);
    }
  };

  const handleLocate = async () => {
    if (locating) return;
    setLocating(true);
    setLocationStatus(null);
    try {
      const coordinates = await requestCurrentLocation();
      onChange({
        ...config,
        ...coordinates,
        cityName: AUTO_LOCATION_CITY_NAME,
        locationMode: 'auto',
      });
      setLocationStatus('success');
    } catch (error) {
      setLocationStatus(error instanceof WeatherLocationError ? error.code : 'unavailable');
    } finally {
      setLocating(false);
    }
  };

  const locationMessage = (() => {
    if (locationStatus === 'success') {
      return isZh ? '已获取当前位置，点击保存后生效' : 'Location found. Save to apply it.';
    }
    if (locationStatus === 'denied') {
      return isZh ? '定位权限未开启，仍沿用原地点' : 'Location permission was not granted; the previous place is kept.';
    }
    if (locationStatus === 'unsupported') {
      return isZh ? '当前浏览器不支持定位，请手动选择城市' : 'Geolocation is unavailable; choose a city manually.';
    }
    if (locationStatus === 'timeout') {
      return isZh ? '定位超时，请重试或手动选择城市' : 'Location timed out; retry or choose a city.';
    }
    if (locationStatus === 'unavailable') {
      return isZh ? '暂时无法获取位置，仍沿用原地点' : 'Location is temporarily unavailable; the previous place is kept.';
    }
    return null;
  })();

  const displayCity =
    config.locationMode === 'auto' || config.cityName === AUTO_LOCATION_CITY_NAME
      ? isZh
        ? '当前位置'
        : 'Current location'
      : config.cityName;

  const themes: Array<{ id: WeatherThemePreset; label: string; desc: string }> = [
    { id: 'balanced-glass', label: isZh ? '均衡玻璃' : 'Balanced', desc: isZh ? '当前天气与多日预报' : 'Current conditions and forecast' },
    { id: 'current-compact', label: isZh ? '当前极简' : 'Current', desc: isZh ? '突出温度、图标与体感' : 'Temperature, icon, and essentials' },
    { id: 'forecast-focus', label: isZh ? '预报优先' : 'Forecast', desc: isZh ? '为未来天气留出更多空间' : 'More room for upcoming days' },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{isZh ? '天气样式' : 'Weather Style'}</Label>
        <div className="grid grid-cols-3 gap-2">
          {themes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              aria-pressed={config.themePreset === theme.id}
              onClick={() => onChange({ ...config, themePreset: theme.id })}
              className={cn(
                'rounded-xl border p-2.5 text-left transition-colors',
                config.themePreset === theme.id
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              <div className="text-xs font-medium">{theme.label}</div>
              <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{theme.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '定位方式' : 'Location Mode'}</Label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={config.locationMode === 'manual' ? 'secondary' : 'outline'}
            aria-pressed={config.locationMode === 'manual'}
            onClick={() => {
              setLocationStatus(null);
              onChange({ ...config, locationMode: 'manual' });
            }}
          >
            <MapPin className="h-3.5 w-3.5" />
            {isZh ? '手动城市' : 'Manual city'}
          </Button>
          <Button
            type="button"
            variant={config.locationMode === 'auto' ? 'secondary' : 'outline'}
            aria-pressed={config.locationMode === 'auto'}
            disabled={locating}
            onClick={() => void handleLocate()}
          >
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {locating
              ? isZh
                ? '定位中...'
                : 'Locating...'
              : config.locationMode === 'auto'
                ? isZh
                  ? '重新定位'
                  : 'Relocate'
                : isZh
                  ? '当前位置'
                  : 'Current location'}
          </Button>
        </div>
        <p className="text-[11px] text-slate-400">
          {isZh ? '当前草稿地点' : 'Draft location'}：{displayCity} · {config.latitude.toFixed(3)}, {config.longitude.toFixed(3)}
        </p>
        {locationMessage ? <p className={cn('text-xs', locationStatus === 'success' ? 'text-emerald-300' : 'text-amber-300')}>{locationMessage}</p> : null}
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '城市搜索（Open-Meteo 公共接口）' : 'Search City (Open-Meteo)'}</Label>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void handleSearchCity();
              }
            }}
            placeholder={isZh ? '输入城市名，如 苏州 / Tokyo...' : 'Enter city name...'}
          />
          <Button type="button" variant="secondary" disabled={searching} onClick={() => void handleSearchCity()}>
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            <span>{isZh ? '搜索' : 'Search'}</span>
          </Button>
        </div>
        {searchError ? <p className="text-xs text-amber-300">{searchError}</p> : null}
        {results.length > 0 ? (
          <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-white/10 bg-slate-950/40 p-2">
            {results.map((hit) => {
              const subtitle = [hit.admin1, hit.country].filter(Boolean).join(' · ');
              return (
                <button
                  key={hit.id}
                  type="button"
                  onClick={() => {
                    onChange({
                      ...config,
                      cityName: hit.name.slice(0, 40),
                      latitude: Number(hit.latitude.toFixed(4)),
                      longitude: Number(hit.longitude.toFixed(4)),
                      locationMode: 'manual',
                    });
                    setResults([]);
                    setQuery('');
                    setLocationStatus(null);
                  }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-white/10"
                >
                  <span className="flex items-center gap-1.5 font-medium text-slate-100">
                    <MapPin className="h-3 w-3 text-sky-300" />
                    {hit.name}
                  </span>
                  <span className="truncate text-[11px] text-slate-400">{subtitle}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '热门城市快捷选择' : 'Popular Cities'}</Label>
        <div className="flex flex-wrap gap-1.5">
          {WEATHER_CITY_PRESETS.map((city) => {
            const label = isZh ? city.nameZh : city.nameEn;
            const active =
              config.locationMode === 'manual' &&
              Math.abs(config.latitude - city.latitude) < 0.05 &&
              Math.abs(config.longitude - city.longitude) < 0.05;
            return (
              <button
                key={city.nameEn}
                type="button"
                onClick={() => {
                  setLocationStatus(null);
                  onChange({
                    ...config,
                    cityName: label,
                    latitude: city.latitude,
                    longitude: city.longitude,
                    locationMode: 'manual',
                  });
                }}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs transition-colors',
                  active
                    ? 'border-sky-300/60 bg-sky-400/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '温度单位' : 'Temperature Unit'}</Label>
        <div className="grid grid-cols-2 gap-2">
          {(['celsius', 'fahrenheit'] as WeatherUnit[]).map((unitKey) => (
            <button
              key={unitKey}
              type="button"
              onClick={() => onChange({ ...config, unit: unitKey })}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs transition-colors',
                config.unit === unitKey
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              {unitKey === 'celsius'
                ? isZh
                  ? '摄氏度 (°C)'
                  : 'Celsius (°C)'
                : isZh
                  ? '华氏度 (°F)'
                  : 'Fahrenheit (°F)'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>{isZh ? '自动刷新间隔' : 'Refresh Interval'}</Label>
          <span className="font-mono text-sky-300">{config.refreshIntervalMin} {isZh ? '分钟' : 'min'}</span>
        </div>
        <Slider
          min={10}
          max={180}
          step={5}
          value={[config.refreshIntervalMin]}
          onValueChange={([value]) => onChange({ ...config, refreshIntervalMin: value })}
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <Label htmlFor="weather-show-forecast">{isZh ? '显示多日预报' : 'Show multi-day forecast'}</Label>
        <Switch
          id="weather-show-forecast"
          checked={config.showForecast}
          onCheckedChange={(checked) => onChange({ ...config, showForecast: checked })}
        />
      </div>
    </div>
  );
}
