import { CloudSun } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { DEFAULT_WEATHER_CONFIG, type WeatherConfig, WeatherConfigSchema } from './schema';
import { WeatherSettings } from './WeatherSettings';
import { WeatherWidget } from './WeatherWidget';

export const weatherWidgetDefinition = defineWidget<WeatherConfig>({
  type: 'weather',
  version: '1.0.0',
  order: 18,
  name: 'Weather',
  description: 'Live local & global weather forecast powered by Open-Meteo public API.',
  meta: {
    zh: {
      name: '实时天气',
      description: '基于 Open-Meteo 长效公共气象接口，支持全球城市检索、实时气温湿度与多日预报。',
    },
    en: {
      name: 'Weather',
      description:
        'Real-time temperature, humidity, wind, and multi-day forecast powered by Open-Meteo.',
    },
  },
  category: 'productivity',
  icon: CloudSun,
  surface: 'card',
  defaultSize: { w: 4, h: 2 },
  mobileSize: { w: 4, h: 2 },
  minSize: { w: 2, h: 2 },
  maxSize: { w: 6, h: 3 },
  configSchema: WeatherConfigSchema,
  defaultConfig: DEFAULT_WEATHER_CONFIG,
  Component: WeatherWidget,
  ConfigPanel: WeatherSettings,
});

export default weatherWidgetDefinition;
