import { z } from 'zod';
import type { WeatherUnit } from './schema';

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

export interface GeocodingHit {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

const OpenMeteoResponseSchema = z
  .object({
    current: z.object({
      temperature_2m: z.number(),
      apparent_temperature: z.number(),
      relative_humidity_2m: z.number(),
      wind_speed_10m: z.number(),
      weather_code: z.number(),
    }),
    daily: z.object({
      time: z.array(z.string()),
      weather_code: z.array(z.number()),
      temperature_2m_max: z.array(z.number()),
      temperature_2m_min: z.array(z.number()),
    }),
  })
  .refine(
    ({ daily }) =>
      daily.time.length === daily.weather_code.length &&
      daily.time.length === daily.temperature_2m_max.length &&
      daily.time.length === daily.temperature_2m_min.length,
    { message: 'Daily forecast arrays must have matching lengths' },
  );

const GeocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string().min(1),
        admin1: z.string().optional(),
        country: z.string().optional(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }),
    )
    .optional(),
});

export function parseWeatherSnapshot(raw: unknown): WeatherSnapshot {
  const { current, daily } = OpenMeteoResponseSchema.parse(raw);
  return {
    temperature: Math.round(current.temperature_2m),
    apparentTemperature: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    windSpeed: Math.round(current.wind_speed_10m),
    weatherCode: current.weather_code,
    daily: daily.time.map((date, index) => ({
      date,
      code: daily.weather_code[index],
      tempMax: Math.round(daily.temperature_2m_max[index]),
      tempMin: Math.round(daily.temperature_2m_min[index]),
    })),
  };
}

export function parseGeocodingHits(raw: unknown): GeocodingHit[] {
  return GeocodingResponseSchema.parse(raw).results ?? [];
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
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseWeatherSnapshot(await response.json());
}

export async function searchOpenMeteoCities(query: string, locale: 'zh' | 'en') {
  const params = new URLSearchParams({
    name: query,
    count: '6',
    language: locale,
    format: 'json',
  });
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseGeocodingHits(await response.json());
}
