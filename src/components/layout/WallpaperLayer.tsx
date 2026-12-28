import { ImageIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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

const CROSSFADE_DURATION_MS = 750;
const CROSSFADE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const LAST_WALLPAPER_SNAPSHOT_KEY = 'cybertab:last-wallpaper-v1';

interface LastWallpaperSnapshot {
  mode: 'daily' | 'url';
  src: string;
  caption?: string;
}

function readLastWallpaperSnapshot(): LastWallpaperSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LAST_WALLPAPER_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastWallpaperSnapshot>;
    if (
      (parsed.mode === 'daily' || parsed.mode === 'url') &&
      typeof parsed.src === 'string' &&
      isSafeHttpUrl(parsed.src)
    ) {
      return {
        mode: parsed.mode,
        src: parsed.src,
        caption: typeof parsed.caption === 'string' ? parsed.caption : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeLastWallpaperSnapshot(snapshot: LastWallpaperSnapshot | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!snapshot) {
      window.localStorage.removeItem(LAST_WALLPAPER_SNAPSHOT_KEY);
      if (typeof document !== 'undefined' && document.body) {
        document.body.style.backgroundImage = '';
      }
      return;
    }
    window.localStorage.setItem(LAST_WALLPAPER_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

interface BingResponse {
  images?: Array<{
    url?: string;
    urlbase?: string;
    title?: string;
    copyright?: string;
  }>;
}

interface WallpaperSlide {
  id: number;
  src: string;
  caption?: string;
}

export type ImageLoaderFn = (url: string) => Promise<boolean>;

function defaultImageLoader(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        void (async () => {
          try {
            await img.decode();
          } catch {
            // decode() can reject on certain formats even after onload succeeds
          }
          resolve(true);
        })();
      } else {
        resolve(true);
      }
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/**
 * Preloads candidate wallpaper URLs sequentially (e.g. 4K UHD followed by 1080p fallback)
 * and resolves with the first URL that successfully loads and decodes.
 */
export async function preloadWallpaperCandidates(
  candidates: string[],
  loader: ImageLoaderFn = defaultImageLoader,
): Promise<string | null> {
  const seen = new Set<string>();
  for (const url of candidates) {
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const loaded = await loader(url);
    if (loaded) return url;
  }
  return null;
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

export function useDailyWallpaper(enabled: boolean, dailyIndex: number) {
  const { t, intlLocale } = useI18n();
  const dateKey = getDateKey();
  return useSWR(
    enabled ? ['bing-daily', dateKey, intlLocale, dailyIndex] : null,
    async ([, key, mkt, idx]) =>
      fetchBingDailyWallpaper(key, mkt, idx, t.canvasSettings.dailyFallbackTitle),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60 * 60 * 1000,
      keepPreviousData: true,
    },
  );
}

export function WallpaperLayer() {
  const wallpaper = useAppStore((s) => s.wallpaper);
  const editMode = useAppStore((s) => s.editMode);
  const hydrated = useAppStore((s) => s.hydrated);

  const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);
  const [localLoading, setLocalLoading] = useState(false);

  // Hydrate the last rendered http(s) wallpaper synchronously before first paint
  // so normal refreshes keep the background steady without flashing empty or re-fading.
  const initialSnapshotRef = useRef<LastWallpaperSnapshot | null | undefined>(undefined);
  if (initialSnapshotRef.current === undefined) {
    initialSnapshotRef.current = readLastWallpaperSnapshot();
  }
  const initialSlide: WallpaperSlide | null = initialSnapshotRef.current
    ? {
        id: 0,
        src: initialSnapshotRef.current.src,
        caption: initialSnapshotRef.current.caption,
      }
    : null;

  const [baseSlide, setBaseSlide] = useState<WallpaperSlide | null>(initialSlide);
  const [baseVisible, setBaseVisible] = useState(true);
  const [incomingSlide, setIncomingSlide] = useState<WallpaperSlide | null>(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  const nextSlideIdRef = useRef(1);
  const activeSrcRef = useRef<string | null>(initialSlide?.src ?? null);
  const commitTimerRef = useRef<number | null>(null);
  const fadeOutTimerRef = useRef<number | null>(null);
  const ownedBlobUrlsRef = useRef<Set<string>>(new Set());

  const dailyIndex = wallpaper.dailyIndex ?? 0;
  const { data: dailyData } = useDailyWallpaper(hydrated && wallpaper.mode === 'daily', dailyIndex);

  useEffect(() => {
    let active = true;

    const loadLocal = async () => {
      if (wallpaper.mode !== 'local' || !wallpaper.localBlobKey) {
        setLocalLoading(false);
        setLocalObjectUrl(null);
        return;
      }
      setLocalLoading(true);
      const blob = await loadWallpaperBlob(wallpaper.localBlobKey);
      if (!active) return;
      if (blob) {
        const createdUrl = URL.createObjectURL(blob);
        ownedBlobUrlsRef.current.add(createdUrl);
        setLocalObjectUrl(createdUrl);
      } else {
        setLocalObjectUrl(null);
      }
      setLocalLoading(false);
    };

    void loadLocal();

    return () => {
      active = false;
    };
  }, [wallpaper.mode, wallpaper.localBlobKey]);

  // Safely revoke blob URLs once no active or transitioning slide references them
  useEffect(() => {
    for (const url of Array.from(ownedBlobUrlsRef.current)) {
      if (url !== localObjectUrl && url !== baseSlide?.src && url !== incomingSlide?.src) {
        URL.revokeObjectURL(url);
        ownedBlobUrlsRef.current.delete(url);
      }
    }
  }, [localObjectUrl, baseSlide?.src, incomingSlide?.src]);

  // Clean up timers and remaining blob URLs on unmount
  useEffect(() => {
    const ownedBlobs = ownedBlobUrlsRef.current;
    return () => {
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
      }
      if (fadeOutTimerRef.current !== null) {
        window.clearTimeout(fadeOutTimerRef.current);
      }
      for (const url of ownedBlobs) {
        URL.revokeObjectURL(url);
      }
      ownedBlobs.clear();
    };
  }, []);

  let targetKind: 'none' | 'loading' | 'image' = 'none';
  let candidateList: string[] = [];
  let targetCaption: string | undefined;

  if (!hydrated) {
    targetKind = 'loading';
  } else if (wallpaper.mode === 'url') {
    if (isSafeHttpUrl(wallpaper.remoteUrl)) {
      targetKind = 'image';
      candidateList = [wallpaper.remoteUrl];
    }
  } else if (wallpaper.mode === 'local') {
    if (localLoading) {
      targetKind = 'loading';
    } else if (localObjectUrl) {
      targetKind = 'image';
      candidateList = [localObjectUrl];
    }
  } else if (wallpaper.mode === 'daily') {
    if (dailyData?.imageUrl) {
      targetKind = 'image';
      candidateList = dailyData.fallbackUrl
        ? [dailyData.imageUrl, dailyData.fallbackUrl]
        : [dailyData.imageUrl];
      targetCaption = dailyData.title || dailyData.copyright;
    } else {
      targetKind = 'loading';
    }
  }

  const candidateKey = candidateList.join('\n');

  useEffect(() => {
    if (targetKind === 'loading') {
      return;
    }

    if (targetKind === 'none') {
      writeLastWallpaperSnapshot(null);
      activeSrcRef.current = null;
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }
      setIncomingSlide(null);
      setIncomingVisible(false);
      setBaseVisible(false);

      if (fadeOutTimerRef.current !== null) {
        window.clearTimeout(fadeOutTimerRef.current);
      }
      fadeOutTimerRef.current = window.setTimeout(() => {
        fadeOutTimerRef.current = null;
        setBaseSlide(null);
      }, CROSSFADE_DURATION_MS + 60);
      return;
    }

    const candidates = candidateKey ? candidateKey.split('\n') : [];
    if (candidates.length === 0) return;

    if (activeSrcRef.current && candidates.includes(activeSrcRef.current)) {
      if (fadeOutTimerRef.current !== null) {
        window.clearTimeout(fadeOutTimerRef.current);
        fadeOutTimerRef.current = null;
      }
      if (wallpaper.mode === 'daily' || wallpaper.mode === 'url') {
        writeLastWallpaperSnapshot({
          mode: wallpaper.mode,
          src: activeSrcRef.current,
          caption: targetCaption,
        });
      }
      setBaseVisible(true);
      return;
    }

    let cancelled = false;

    const preloadAndSwap = async () => {
      const loadedUrl = await preloadWallpaperCandidates(candidates);
      if (cancelled || !loadedUrl) return;

      if (fadeOutTimerRef.current !== null) {
        window.clearTimeout(fadeOutTimerRef.current);
        fadeOutTimerRef.current = null;
      }

      if (activeSrcRef.current === loadedUrl) {
        setBaseVisible(true);
        return;
      }

      activeSrcRef.current = loadedUrl;
      if (wallpaper.mode === 'daily' || wallpaper.mode === 'url') {
        writeLastWallpaperSnapshot({
          mode: wallpaper.mode,
          src: loadedUrl,
          caption: targetCaption,
        });
      } else {
        writeLastWallpaperSnapshot(null);
      }
      const nextSlide: WallpaperSlide = {
        id: nextSlideIdRef.current++,
        src: loadedUrl,
        caption: targetCaption,
      };
      setBaseVisible(true);
      setIncomingVisible(false);
      setIncomingSlide(nextSlide);
    };

    void preloadAndSwap();

    return () => {
      cancelled = true;
    };
  }, [targetKind, candidateKey, targetCaption, wallpaper.mode]);

  useEffect(() => {
    if (!incomingSlide) return;

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIncomingVisible(true);
      });
    });

    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current);
    }
    commitTimerRef.current = window.setTimeout(() => {
      commitTimerRef.current = null;
      setBaseSlide(incomingSlide);
      setBaseVisible(true);
      setIncomingSlide(null);
      setIncomingVisible(false);
    }, CROSSFADE_DURATION_MS + 80);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [incomingSlide]);

  const fallbackGradient =
    GRADIENT_PRESETS[wallpaper.presetGradient]?.style ?? GRADIENT_PRESETS['cyber-abyss'].style;

  const hasVisibleImage = Boolean((baseSlide && baseVisible) || incomingSlide);
  const displayedSlide = incomingVisible && incomingSlide ? incomingSlide : baseSlide;
  const displayedCaption = wallpaper.mode === 'daily' ? displayedSlide?.caption : undefined;

  const baseScale = wallpaper.blur > 0 ? 1.04 : 1;
  const incomingStartScale = wallpaper.blur > 0 ? 1.07 : 1.03;
  const blurFilter = wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 transition-[background-color,opacity] duration-500"
        style={{
          background: wallpaper.mode === 'solid' ? wallpaper.solidColor : fallbackGradient,
        }}
      />

      {baseSlide ? (
        <img
          key={`base-${baseSlide.id}`}
          src={baseSlide.src}
          alt=""
          onError={() => {
            if (activeSrcRef.current === baseSlide.src) {
              activeSrcRef.current = null;
            }
            writeLastWallpaperSnapshot(null);
            setBaseSlide(null);
          }}
          className="wallpaper-crossfade-layer absolute inset-0 h-full w-full object-cover object-center"
          style={{
            opacity: baseVisible ? 1 : 0,
            filter: blurFilter,
            transform: baseScale !== 1 ? `scale(${baseScale})` : undefined,
            transition: `opacity ${CROSSFADE_DURATION_MS}ms ${CROSSFADE_EASING}`,
          }}
        />
      ) : null}

      {incomingSlide ? (
        <img
          key={`incoming-${incomingSlide.id}`}
          src={incomingSlide.src}
          alt=""
          className="wallpaper-crossfade-layer absolute inset-0 h-full w-full object-cover object-center will-change-[opacity,transform]"
          style={{
            opacity: incomingVisible ? 1 : 0,
            filter: blurFilter,
            transform: incomingVisible
              ? baseScale !== 1
                ? `scale(${baseScale})`
                : 'scale(1)'
              : `scale(${incomingStartScale})`,
            transition: `opacity ${CROSSFADE_DURATION_MS}ms ${CROSSFADE_EASING}, transform ${CROSSFADE_DURATION_MS}ms ${CROSSFADE_EASING}`,
          }}
        />
      ) : null}

      {/* Clean contrast dimmer overlay */}
      <div
        className="absolute inset-0 transition-[background-color,opacity] duration-300"
        style={{
          background: `radial-gradient(circle at 50% 0%, rgba(15, 23, 42, ${Math.max(
            0.04,
            wallpaper.dimmer / 100 - 0.1,
          )}) 0%, rgba(15, 23, 42, ${Math.min(0.88, wallpaper.dimmer / 100 + 0.08)}) 100%)`,
          backdropFilter:
            !hasVisibleImage && wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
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
      {displayedCaption ? (
        <div className="fixed bottom-4 left-5 z-10 flex max-w-md items-center gap-2 rounded-full border border-white/15 bg-slate-900/45 px-3 py-1 text-[11px] text-slate-100 backdrop-blur-md transition-opacity duration-500">
          <ImageIcon className="h-3 w-3 shrink-0 text-sky-200" />
          <span className="truncate">{displayedCaption}</span>
        </div>
      ) : null}
    </div>
  );
}
