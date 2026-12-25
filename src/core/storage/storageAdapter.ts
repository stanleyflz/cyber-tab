import { del, get, set } from 'idb-keyval';
import { nanoid } from 'nanoid';
import type { StateStorage } from 'zustand/middleware';
import type { DailyWallpaperCache } from '@/types/schema';

const WALLPAPER_BLOB_PREFIX = 'wallpaper-blob:';
const DAILY_CACHE_PREFIX = 'daily-wallpaper:';

function hasChromeStorageLocal(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof (globalThis as { chrome?: typeof chrome }).chrome !== 'undefined' &&
    Boolean((globalThis as { chrome?: typeof chrome }).chrome?.storage?.local)
  );
}

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

/**
 * Environment-adaptive Zustand storage backend.
 * Prefers `chrome.storage.local` inside MV3 extension context and falls back
 * cleanly to `localStorage` during local Vite development or Node tests.
 */
export const adaptiveStateStorage: StateStorage = {
  async getItem(name: string): Promise<string | null> {
    try {
      if (hasChromeStorageLocal()) {
        const result = await chrome.storage.local.get(name);
        const value = result[name];
        if (typeof value === 'string') return value;
        if (value !== undefined && value !== null) return JSON.stringify(value);
        return null;
      }
      if (hasLocalStorage()) {
        return window.localStorage.getItem(name);
      }
      return null;
    } catch (error) {
      console.error('[CyberTab storage] getItem failed:', error);
      return null;
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    try {
      if (hasChromeStorageLocal()) {
        await chrome.storage.local.set({ [name]: value });
        return;
      }
      if (hasLocalStorage()) {
        window.localStorage.setItem(name, value);
      }
    } catch (error) {
      console.error('[CyberTab storage] setItem failed:', error);
    }
  },

  async removeItem(name: string): Promise<void> {
    try {
      if (hasChromeStorageLocal()) {
        await chrome.storage.local.remove(name);
        return;
      }
      if (hasLocalStorage()) {
        window.localStorage.removeItem(name);
      }
    } catch (error) {
      console.error('[CyberTab storage] removeItem failed:', error);
    }
  },
};

export async function saveWallpaperBlob(blob: Blob, existingKey?: string | null): Promise<string> {
  const newKey = `${WALLPAPER_BLOB_PREFIX}${nanoid(10)}`;
  await set(newKey, blob);
  if (existingKey && existingKey.startsWith(WALLPAPER_BLOB_PREFIX) && existingKey !== newKey) {
    try {
      await del(existingKey);
    } catch (error) {
      console.warn('[CyberTab storage] failed to delete previous wallpaper blob:', error);
    }
  }
  return newKey;
}

export async function loadWallpaperBlob(key: string): Promise<Blob | undefined> {
  try {
    const value = await get<Blob>(key);
    return value instanceof Blob ? value : undefined;
  } catch (error) {
    console.error('[CyberTab storage] loadWallpaperBlob failed:', error);
    return undefined;
  }
}

export async function deleteWallpaperBlob(key: string): Promise<void> {
  try {
    await del(key);
  } catch (error) {
    console.error('[CyberTab storage] deleteWallpaperBlob failed:', error);
  }
}

export async function getDailyWallpaperCache(
  dateKey: string,
): Promise<DailyWallpaperCache | undefined> {
  try {
    return await get<DailyWallpaperCache>(`${DAILY_CACHE_PREFIX}${dateKey}`);
  } catch (error) {
    console.error('[CyberTab storage] getDailyWallpaperCache failed:', error);
    return undefined;
  }
}

export async function setDailyWallpaperCache(
  dateKey: string,
  entry: DailyWallpaperCache,
): Promise<void> {
  try {
    await set(`${DAILY_CACHE_PREFIX}${dateKey}`, entry);
  } catch (error) {
    console.error('[CyberTab storage] setDailyWallpaperCache failed:', error);
  }
}
