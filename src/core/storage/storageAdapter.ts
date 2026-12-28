import { del, get, keys, set } from 'idb-keyval';
import { nanoid } from 'nanoid';
import type { StateStorage } from 'zustand/middleware';
import type { DailyWallpaperCache } from '@/types/schema';

const WALLPAPER_BLOB_PREFIX = 'wallpaper-blob:';
const DAILY_CACHE_PREFIX = 'daily-wallpaper:';

/** Max local wallpaper blob size persisted in IndexedDB (12 MB). */
export const MAX_WALLPAPER_BLOB_BYTES = 12 * 1024 * 1024;
/** Max cached Bing daily wallpaper metadata records kept in IndexedDB. */
export const MAX_DAILY_WALLPAPER_CACHE_ENTRIES = 24;

export function hasChromeStorageLocal(): boolean {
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
 * Synchronously reads the hot-boot snapshot mirrored in `localStorage`
 * so New Tab opens can render the real persisted desktop on Frame 0
 * instead of flashing default widgets while `chrome.storage.local` resolves.
 */
export function readSyncPersistedStateRaw(name: string): string | null {
  try {
    if (hasLocalStorage()) {
      return window.localStorage.getItem(name);
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSyncPersistedStateRaw(name: string, value: string): void {
  try {
    if (hasLocalStorage()) {
      window.localStorage.setItem(name, value);
    }
  } catch {
    // Best-effort mirror; chrome.storage.local remains authoritative in MV3
  }
}

export function removeSyncPersistedStateRaw(name: string): void {
  try {
    if (hasLocalStorage()) {
      window.localStorage.removeItem(name);
    }
  } catch {
    // Ignore privacy-mode or quota errors
  }
}

/**
 * Environment-adaptive Zustand storage backend.
 * Prefers `chrome.storage.local` inside MV3 extension context while keeping
 * a synchronous `localStorage` hot-boot mirror for zero-flash first paint.
 */
export const adaptiveStateStorage: StateStorage = {
  async getItem(name: string): Promise<string | null> {
    try {
      if (hasChromeStorageLocal()) {
        const result = await chrome.storage.local.get(name);
        const value = result[name];
        if (typeof value === 'string') {
          writeSyncPersistedStateRaw(name, value);
          return value;
        }
        if (value !== undefined && value !== null) {
          const serialized = JSON.stringify(value);
          writeSyncPersistedStateRaw(name, serialized);
          return serialized;
        }
        return readSyncPersistedStateRaw(name);
      }
      return readSyncPersistedStateRaw(name);
    } catch (error) {
      console.error('[CyberTab storage] getItem failed:', error);
      return readSyncPersistedStateRaw(name);
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    writeSyncPersistedStateRaw(name, value);
    try {
      if (hasChromeStorageLocal()) {
        await chrome.storage.local.set({ [name]: value });
      }
    } catch (error) {
      console.error('[CyberTab storage] setItem failed:', error);
    }
  },

  async removeItem(name: string): Promise<void> {
    removeSyncPersistedStateRaw(name);
    try {
      if (hasChromeStorageLocal()) {
        await chrome.storage.local.remove(name);
      }
    } catch (error) {
      console.error('[CyberTab storage] removeItem failed:', error);
    }
  },
};

export async function saveWallpaperBlob(blob: Blob, existingKey?: string | null): Promise<string> {
  if (blob.size > MAX_WALLPAPER_BLOB_BYTES) {
    const maxMb = Math.round(MAX_WALLPAPER_BLOB_BYTES / (1024 * 1024));
    throw new Error(`Wallpaper image exceeds ${maxMb}MB limit`);
  }
  const newKey = `${WALLPAPER_BLOB_PREFIX}${nanoid(10)}`;
  await set(newKey, blob);
  try {
    const allKeys = await keys();
    const staleKeys = allKeys.filter(
      (k): k is string =>
        typeof k === 'string' && k.startsWith(WALLPAPER_BLOB_PREFIX) && k !== newKey,
    );
    if (
      existingKey &&
      existingKey.startsWith(WALLPAPER_BLOB_PREFIX) &&
      existingKey !== newKey &&
      !staleKeys.includes(existingKey)
    ) {
      staleKeys.push(existingKey);
    }
    for (const staleKey of staleKeys) {
      await del(staleKey);
    }
  } catch (error) {
    console.warn('[CyberTab storage] failed to prune previous wallpaper blobs:', error);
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

export async function pruneDailyWallpaperCache(
  maxEntries = MAX_DAILY_WALLPAPER_CACHE_ENTRIES,
): Promise<void> {
  try {
    const allKeys = await keys();
    const dailyKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(DAILY_CACHE_PREFIX),
    );
    if (dailyKeys.length <= maxEntries) return;

    const entries: Array<{ key: string; fetchedAt: number }> = [];
    for (const key of dailyKeys) {
      const value = await get<DailyWallpaperCache>(key);
      entries.push({ key, fetchedAt: value?.fetchedAt ?? 0 });
    }
    entries.sort((a, b) => b.fetchedAt - a.fetchedAt);
    const toDelete = entries.slice(maxEntries);
    for (const item of toDelete) {
      await del(item.key);
    }
  } catch (error) {
    console.warn('[CyberTab storage] pruneDailyWallpaperCache failed:', error);
  }
}

export async function setDailyWallpaperCache(
  dateKey: string,
  entry: DailyWallpaperCache,
): Promise<void> {
  try {
    await set(`${DAILY_CACHE_PREFIX}${dateKey}`, entry);
    await pruneDailyWallpaperCache();
  } catch (error) {
    console.error('[CyberTab storage] setDailyWallpaperCache failed:', error);
  }
}
