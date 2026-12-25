import { ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { useI18n } from '@/core/i18n';
import {
  getDailyWallpaperCache,
  loadWallpaperBlob,
  setDailyWallpaperCache,
} from '@/core/storage/storageAdapter';
import { useAppStore } from '@/core/store/useAppStore';
import { getDateKey, isSafeHttpUrl } from '@/lib/utils';
import type { DailyWallpaperCache, GradientPreset } from '@/types/schema';

export const GRADIENT_PRESETS: Record<GradientPreset, { style: string }> = {
  'cyber-abyss': {
    style:
      'radial-gradient(ellipse 85% 65% at 18% 12%, rgba(56, 189, 248, 0.34), transparent 62%), radial-gradient(ellipse 75% 60% at 85% 82%, rgba(99, 102, 241, 0.32), transparent 60%), radial-gradient(ellipse 65% 50% at 52% 48%, rgba(30, 58, 138, 0.38), transparent 70%), linear-gradient(145deg, #0f172a 0%, #172554 48%, #0c1829 100%)',
  },
  'neon-matrix': {
    style:
      'radial-gradient(ellipse 80% 60% at 15% 80%, rgba(52, 211, 153, 0.30), transparent 62%), radial-gradient(ellipse 70% 55% at 85% 18%, rgba(56, 189, 248, 0.28), transparent 60%), linear-gradient(155deg, #0b1920 0%, #134e4a 52%, #0f172a 100%)',
  },
  'deep-nebula': {
    style:
      'radial-gradient(ellipse 75% 60% at 76% 18%, rgba(167, 139, 250, 0.36), transparent 62%), radial-gradient(ellipse 72% 55% at 18% 84%, rgba(244, 114, 182, 0.24), transparent 60%), linear-gradient(145deg, #1e1b4b 0%, #312e81 48%, #0f172a 100%)',
  },
  'aurora-protocol': {
    style:
      'radial-gradient(ellipse 82% 55% at 22% 16%, rgba(251, 191, 36, 0.26), transparent 62%), radial-gradient(ellipse 75% 58% at 82% 76%, rgba(244, 114, 182, 0.26), transparent 62%), radial-gradient(ellipse 65% 50% at 55% 45%, rgba(56, 189, 248, 0.22), transparent 68%), linear-gradient(155deg, #1e293b 0%, #334155 50%, #0f172a 100%)',
  },
};

interface BingResponse {
  images?: Array<{
    url?: string;
    urlbase?: string;
    title?: string;
    copyright?: string;
  }>;
}

function toFullBingUrl(rawUrl: string): string {
  return rawUrl.startsWith('http') ? rawUrl : `https://www.bing.com${rawUrl}`;
}

export function buildBingUhdUrl(item: {
  url?: string;
  urlbase?: string;
}): { uhdUrl: string; fallbackUrl?: string } | null {
  const fallbackUrl = item.url ? toFullBingUrl(item.url) : undefined;
  if (item.urlbase) {
    const uhdUrl = toFullBingUrl(`${item.urlbase}_UHD.jpg`);
    return {
      uhdUrl,
      fallbackUrl: fallbackUrl && fallbackUrl !== uhdUrl ? fallbackUrl : undefined,
    };
  }
  if (!fallbackUrl) return null;
  const upgraded = fallbackUrl.replace(/_(1366x768|1920x1080)(\.jpg)/i, '_UHD$2');
  return {
    uhdUrl: upgraded,
    fallbackUrl: upgraded !== fallbackUrl ? fallbackUrl : undefined,
  };
}

async function fetchBingDailyWallpaper(
  dateKey: string,
  mkt: string,
  dailyIndex: number,
  fallbackTitle: string,
): Promise<DailyWallpaperCache | null> {
  const safeIdx = Math.max(0, Math.min(7, Math.floor(dailyIndex)));
  const cacheKey = `${dateKey}-${mkt}-uhd-idx${safeIdx}`;
  const cached = await getDailyWallpaperCache(cacheKey);
  if (cached && isSafeHttpUrl(cached.imageUrl)) {
    return cached;
  }

  try {
    const response = await fetch(
      `https://www.bing.com/HPImageArchive.aspx?format=js&idx=${safeIdx}&n=1&mkt=${mkt}&uhd=1&uhdwidth=3840&uhdheight=2160`,
      { method: 'GET' },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload = (await response.json()) as BingResponse;
    const item = payload.images?.[0];
    if (!item) {
      return null;
    }
    const resolved = buildBingUhdUrl(item);
    if (!resolved || !isSafeHttpUrl(resolved.uhdUrl)) {
      return null;
    }
    const entry: DailyWallpaperCache = {
      dateKey: cacheKey,
      imageUrl: resolved.uhdUrl,
      fallbackUrl:
        resolved.fallbackUrl && isSafeHttpUrl(resolved.fallbackUrl)
          ? resolved.fallbackUrl
          : undefined,
      title: item.title ?? fallbackTitle,
      copyright: item.copyright ?? 'Bing',
      fetchedAt: Date.now(),
    };
    await setDailyWallpaperCache(cacheKey, entry);
    return entry;
  } catch (error) {
    console.warn('[CyberTab wallpaper] Bing daily wallpaper unavailable, using fallback:', error);
    return null;
  }
}

export function WallpaperLayer() {
  const { t, intlLocale } = useI18n();
  const wallpaper = useAppStore((s) => s.wallpaper);
  const editMode = useAppStore((s) => s.editMode);
  const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);
  const [imgLoadError, setImgLoadError] = useState(false);
  const [useFallbackDaily, setUseFallbackDaily] = useState(false);

  const dateKey = getDateKey();
  const dailyIndex = wallpaper.dailyIndex ?? 0;
  const { data: dailyData } = useSWR(
    wallpaper.mode === 'daily' ? ['bing-daily', dateKey, intlLocale, dailyIndex] : null,
    async ([, key, mkt, idx]) =>
      fetchBingDailyWallpaper(key, mkt, idx, t.canvasSettings.dailyFallbackTitle),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60 * 60 * 1000,
    },
  );

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadLocal = async () => {
      if (wallpaper.mode !== 'local' || !wallpaper.localBlobKey) {
        setLocalObjectUrl(null);
        return;
      }
      const blob = await loadWallpaperBlob(wallpaper.localBlobKey);
      if (!active) return;
      if (blob) {
        createdUrl = URL.createObjectURL(blob);
        setLocalObjectUrl(createdUrl);
        setImgLoadError(false);
      } else {
        setLocalObjectUrl(null);
      }
    };

    void loadLocal();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [wallpaper.mode, wallpaper.localBlobKey]);

  useEffect(() => {
    setImgLoadError(false);
    setUseFallbackDaily(false);
  }, [wallpaper.mode, wallpaper.remoteUrl, wallpaper.dailyIndex, dailyData?.imageUrl]);

  const fallbackGradient =
    GRADIENT_PRESETS[wallpaper.presetGradient]?.style ?? GRADIENT_PRESETS['cyber-abyss'].style;

  let activeImageUrl: string | null = null;
  if (wallpaper.mode === 'url' && isSafeHttpUrl(wallpaper.remoteUrl)) {
    activeImageUrl = wallpaper.remoteUrl;
  } else if (wallpaper.mode === 'local' && localObjectUrl) {
    activeImageUrl = localObjectUrl;
  } else if (wallpaper.mode === 'daily' && dailyData?.imageUrl) {
    activeImageUrl =
      useFallbackDaily && dailyData.fallbackUrl ? dailyData.fallbackUrl : dailyData.imageUrl;
  }

  const showImage = Boolean(activeImageUrl) && !imgLoadError;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: wallpaper.mode === 'solid' ? wallpaper.solidColor : fallbackGradient,
        }}
      />

      {showImage && activeImageUrl ? (
        <img
          src={activeImageUrl}
          alt=""
          onError={() => {
            if (wallpaper.mode === 'daily' && !useFallbackDaily && dailyData?.fallbackUrl) {
              setUseFallbackDaily(true);
            } else {
              setImgLoadError(true);
            }
          }}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-100 transition-opacity duration-500"
          style={{
            filter: wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
            transform: wallpaper.blur > 0 ? 'scale(1.04)' : undefined,
          }}
        />
      ) : null}

      {/* Clean contrast dimmer overlay */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{
          background: `radial-gradient(circle at 50% 0%, rgba(15, 23, 42, ${Math.max(
            0.04,
            wallpaper.dimmer / 100 - 0.1,
          )}) 0%, rgba(15, 23, 42, ${Math.min(0.88, wallpaper.dimmer / 100 + 0.08)}) 100%)`,
          backdropFilter: !showImage && wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
        }}
      />

      {/* Subtle clean dot alignment layer */}
      {wallpaper.showCyberGrid ? (
        <div
          className={
            editMode
              ? 'canvas-edit-grid absolute inset-0 opacity-85 transition-opacity duration-300'
              : 'canvas-dot-overlay absolute inset-0 opacity-50 transition-opacity duration-300'
          }
        />
      ) : editMode ? (
        <div className="canvas-edit-grid absolute inset-0 opacity-70 transition-opacity duration-300" />
      ) : null}

      {/* Daily photo subtle caption */}
      {wallpaper.mode === 'daily' && dailyData && !imgLoadError ? (
        <div className="fixed bottom-4 left-5 z-10 flex max-w-md items-center gap-2 rounded-full border border-white/15 bg-slate-900/45 px-3 py-1 text-[11px] text-slate-100 backdrop-blur-md">
          <ImageIcon className="h-3 w-3 shrink-0 text-sky-200" />
          <span className="truncate">{dailyData.title || dailyData.copyright}</span>
        </div>
      ) : null}
    </div>
  );
}
