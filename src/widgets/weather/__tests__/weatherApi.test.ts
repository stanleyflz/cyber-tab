import { describe, expect, it } from 'vitest';
import { parseGeocodingHits, parseWeatherSnapshot } from '../weatherApi';
import {
  mapGeolocationError,
  normalizeCoordinates,
  WeatherLocationError,
} from '../weatherLocation';

const validWeatherResponse = {
  current: {
    temperature_2m: 18.4,
    apparent_temperature: 17.6,
    relative_humidity_2m: 64.5,
    wind_speed_10m: 12.4,
    weather_code: 2,
  },
  daily: {
    time: ['2026-12-30', '2026-12-31'],
    weather_code: [2, 61],
    temperature_2m_max: [20.2, 17.1],
    temperature_2m_min: [10.3, 9.8],
  },
};

describe('weatherApi', () => {
  it('validates and maps Open-Meteo weather without replacing real zero values', () => {
    const snapshot = parseWeatherSnapshot({
      ...validWeatherResponse,
      current: { ...validWeatherResponse.current, temperature_2m: 0 },
    });
    expect(snapshot.temperature).toBe(0);
    expect(snapshot.apparentTemperature).toBe(18);
    expect(snapshot.humidity).toBe(65);
    expect(snapshot.daily).toEqual([
      { date: '2026-12-30', code: 2, tempMax: 20, tempMin: 10 },
      { date: '2026-12-31', code: 61, tempMax: 17, tempMin: 10 },
    ]);
  });

  it('rejects missing current fields and mismatched forecast arrays', () => {
    expect(() => parseWeatherSnapshot({ daily: validWeatherResponse.daily })).toThrow();
    expect(() =>
      parseWeatherSnapshot({
        ...validWeatherResponse,
        daily: { ...validWeatherResponse.daily, weather_code: [2] },
      }),
    ).toThrow(/matching lengths/);
  });

  it('validates city search results and supports empty responses', () => {
    expect(parseGeocodingHits({})).toEqual([]);
    expect(
      parseGeocodingHits({
        results: [
          { id: 1, name: 'Suzhou', country: 'China', latitude: 31.3, longitude: 120.6 },
        ],
      }),
    ).toEqual([
      { id: 1, name: 'Suzhou', country: 'China', latitude: 31.3, longitude: 120.6 },
    ]);
    expect(() => parseGeocodingHits({ results: [{ id: 1, name: 'Invalid' }] })).toThrow();
  });
});

describe('weatherLocation', () => {
  it('normalizes coordinates and rejects invalid ranges', () => {
    expect(normalizeCoordinates(31.234567, 120.123456)).toEqual({
      latitude: 31.2346,
      longitude: 120.1235,
    });
    expect(() => normalizeCoordinates(91, 120)).toThrow(WeatherLocationError);
    expect(() => normalizeCoordinates(Number.NaN, 120)).toThrow(WeatherLocationError);
  });

  it('maps browser permission, timeout, and availability errors', () => {
    expect(mapGeolocationError(1)).toBe('denied');
    expect(mapGeolocationError(2)).toBe('unavailable');
    expect(mapGeolocationError(3)).toBe('timeout');
  });
});
