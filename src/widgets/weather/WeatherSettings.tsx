import { Loader2, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { WidgetConfigPanelProps } from '@/core/registry';
import { cn } from '@/lib/utils';
import { WEATHER_CITY_PRESETS, type WeatherConfig, type WeatherUnit } from './schema';

interface GeocodingHit {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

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

  const handleSearchCity = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams({
        name: trimmed,
        count: '6',
        language: isZh ? 'zh' : 'en',
        format: 'json',
      });
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { results?: GeocodingHit[] };
      setResults(data.results ?? []);
      if (!data.results || data.results.length === 0) {
        setSearchError(isZh ? '未找到匹配城市' : 'No matching city found');
      }
    } catch {
      setSearchError(isZh ? '城市检索失败，请稍后重试' : 'City search failed');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{isZh ? '城市搜索（Open-Meteo 公共接口）' : 'Search City (Open-Meteo)'}</Label>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSearchCity();
              }
            }}
            placeholder={isZh ? '输入城市名，如 苏州 / Tokyo...' : 'Enter city name...'}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={searching}
            onClick={() => void handleSearchCity()}
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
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
                    });
                    setResults([]);
                    setQuery('');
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
              Math.abs(config.latitude - city.latitude) < 0.05 &&
              Math.abs(config.longitude - city.longitude) < 0.05;
            return (
              <button
                key={city.nameEn}
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    cityName: label,
                    latitude: city.latitude,
                    longitude: city.longitude,
                  })
                }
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
          {(['celsius', 'fahrenheit'] as WeatherUnit[]).map((unitKey) => {
            const active = config.unit === unitKey;
            return (
              <button
                key={unitKey}
                type="button"
                onClick={() => onChange({ ...config, unit: unitKey })}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs transition-colors',
                  active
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
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <Label htmlFor="weather-show-forecast">
          {isZh ? '宽卡片时显示多日预报' : 'Show multi-day forecast'}
        </Label>
        <Switch
          id="weather-show-forecast"
          checked={config.showForecast}
          onCheckedChange={(checked) => onChange({ ...config, showForecast: checked })}
        />
      </div>
    </div>
  );
}
