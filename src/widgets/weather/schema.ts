import { z } from 'zod';

export const WeatherUnitSchema = z.enum(['celsius', 'fahrenheit']);
export type WeatherUnit = z.infer<typeof WeatherUnitSchema>;

export interface CityPreset {
  nameZh: string;
  nameEn: string;
  latitude: number;
  longitude: number;
}

export const WEATHER_CITY_PRESETS: readonly CityPreset[] = [
  { nameZh: '北京', nameEn: 'Beijing', latitude: 39.9042, longitude: 116.4074 },
  { nameZh: '上海', nameEn: 'Shanghai', latitude: 31.2304, longitude: 121.4737 },
  { nameZh: '广州', nameEn: 'Guangzhou', latitude: 23.1291, longitude: 113.2644 },
  { nameZh: '深圳', nameEn: 'Shenzhen', latitude: 22.5431, longitude: 114.0579 },
  { nameZh: '杭州', nameEn: 'Hangzhou', latitude: 30.2741, longitude: 120.1551 },
  { nameZh: '成都', nameEn: 'Chengdu', latitude: 30.5728, longitude: 104.0668 },
  { nameZh: '武汉', nameEn: 'Wuhan', latitude: 30.5928, longitude: 114.3055 },
  { nameZh: '西安', nameEn: "Xi'an", latitude: 34.3416, longitude: 108.9398 },
  { nameZh: '香港', nameEn: 'Hong Kong', latitude: 22.3193, longitude: 114.1694 },
  { nameZh: '东京', nameEn: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
  { nameZh: '新加坡', nameEn: 'Singapore', latitude: 1.3521, longitude: 103.8198 },
  { nameZh: '伦敦', nameEn: 'London', latitude: 51.5072, longitude: -0.1276 },
  { nameZh: '纽约', nameEn: 'New York', latitude: 40.7128, longitude: -74.006 },
] as const;

export const WeatherLocationModeSchema = z.enum(['auto', 'manual']);
export type WeatherLocationMode = z.infer<typeof WeatherLocationModeSchema>;

export const WeatherThemePresetSchema = z.enum([
  'current-compact',
  'balanced-glass',
  'forecast-focus',
]);
export type WeatherThemePreset = z.infer<typeof WeatherThemePresetSchema>;

export const AUTO_LOCATION_CITY_NAME = '__current_location__';

export const WeatherConfigSchema = z.object({
  cityName: z.string().min(1).max(40).default('北京'),
  latitude: z.number().min(-90).max(90).default(39.9042),
  longitude: z.number().min(-180).max(180).default(116.4074),
  unit: WeatherUnitSchema.default('celsius'),
  showForecast: z.boolean().default(true),
  refreshIntervalMin: z.number().int().min(10).max(180).default(30),
  locationMode: WeatherLocationModeSchema.default('manual'),
  themePreset: WeatherThemePresetSchema.default('balanced-glass'),
});

export type WeatherConfig = z.infer<typeof WeatherConfigSchema>;

export const DEFAULT_WEATHER_CONFIG: WeatherConfig = {
  cityName: '北京',
  latitude: 39.9042,
  longitude: 116.4074,
  unit: 'celsius',
  showForecast: true,
  refreshIntervalMin: 30,
  locationMode: 'manual',
  themePreset: 'balanced-glass',
};
