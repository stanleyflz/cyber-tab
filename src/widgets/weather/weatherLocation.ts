export type WeatherLocationErrorCode = 'unsupported' | 'denied' | 'timeout' | 'unavailable';

export interface CurrentCoordinates {
  latitude: number;
  longitude: number;
}

export class WeatherLocationError extends Error {
  constructor(public readonly code: WeatherLocationErrorCode) {
    super(code);
    this.name = 'WeatherLocationError';
  }
}

export function normalizeCoordinates(latitude: number, longitude: number): CurrentCoordinates {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new WeatherLocationError('unavailable');
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw new WeatherLocationError('unavailable');
  }
  return {
    latitude: Number(latitude.toFixed(4)),
    longitude: Number(longitude.toFixed(4)),
  };
}

export function mapGeolocationError(code: number): WeatherLocationErrorCode {
  if (code === 1) return 'denied';
  if (code === 3) return 'timeout';
  return 'unavailable';
}

async function requestExtensionPermission(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.id || !chrome.permissions?.request) return;
  try {
    const granted = await chrome.permissions.request({ permissions: ['geolocation'] });
    if (!granted) throw new WeatherLocationError('denied');
  } catch (error) {
    if (error instanceof WeatherLocationError) throw error;
    throw new WeatherLocationError('unavailable');
  }
}

export async function requestCurrentLocation(): Promise<CurrentCoordinates> {
  await requestExtensionPermission();
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new WeatherLocationError('unsupported');
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        try {
          resolve(normalizeCoordinates(position.coords.latitude, position.coords.longitude));
        } catch (error) {
          reject(error);
        }
      },
      (error) => reject(new WeatherLocationError(mapGeolocationError(error.code))),
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 10 * 60 * 1_000,
      },
    );
  });
}
