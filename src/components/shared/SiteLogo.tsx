import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildLogoCandidates, extractInitialChar, type LogoIconMode } from '@/lib/logoResolver';
import { cn, isSafeHttpUrl } from '@/lib/utils';
import type { DesktopSpace, GlassMode } from '@/types/schema';

export type LogoShape = 'squircle' | 'circle' | 'tech-cut';
export type LogoSize = 'sm' | 'md' | 'lg';
export type LogoRenderSize = LogoSize | 'xxs' | 'xs';

export interface SiteLogoProps {
  name: string;
  url: string;
  iconMode: LogoIconMode;
  customIconUrl: string;
  /** Optional custom monogram text (1-6 chars); falls back to initial character of name/url. */
  iconText?: string;
  /** Optional custom monogram text hex color (defaults to '#ffffff'). */
  textColor?: string;
  bgColor: string;
  iconOpacity?: number;
  tintLogoBackground: boolean;
  iconShape: LogoShape;
  size?: LogoRenderSize;
  glassMode?: GlassMode;
  /** Set false when rendered inside a parent glass tile/folder to avoid stacking shadows. */
  elevated?: boolean;
  neonGlow?: boolean;
  className?: string;
  onStatusChange?: (status: 'logo' | 'monogram') => void;
}

const SIZE_CLASSES: Record<LogoRenderSize, string> = {
  xxs: 'h-4 w-4 text-[9px]',
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-12 w-12 text-lg',
  md: 'h-[60px] w-[60px] text-2xl',
  lg: 'h-[72px] w-[72px] text-3xl',
};

const SHAPE_STYLES: Record<LogoShape, { className: string; clipPath?: string }> = {
  squircle: { className: 'rounded-[18px]' },
  circle: { className: 'rounded-full' },
  'tech-cut': {
    className: 'rounded-md',
    clipPath: 'polygon(18% 0%, 100% 0%, 100% 82%, 82% 100%, 0% 100%, 0% 18%)',
  },
};

const LOAD_TIMEOUT_MS = 3200;
const MONOGRAM_GRACE_MS = 180;
const FAILED_LOGO_TTL_MS = 6 * 60 * 60 * 1000;
const PERSISTENT_LOGO_CACHE_KEY = 'cybertab:logo-cache-v2';
const MAX_SINGLE_LOGO_DATA_URL_CHARS = 16_384;
const MAX_TOTAL_DATA_URL_CHARS = 960_000;
export const MAX_LOGO_CACHE_ENTRIES = 256;

interface PersistedLogoCachePayload {
  v: 2;
  entries: Array<[string, string, string?]>;
  failed?: Array<[string, number]>;
}

/**
 * Bounded O(1) LRU persistent + in-memory cache of resolved logo URLs & compact inline DataURLs.
 * Persisted synchronously via `localStorage` so opening a New Tab or switching workspaces
 * hits the winning icon on Frame 0 without re-probing 404 candidates or flashing monograms.
 */
const resolvedLogoCache = new Map<string, string>();
const logoDataUrlCache = new Map<string, string>();
const failedLogoCache = new Map<string, number>();
const preloadedImageCache = new Map<string, HTMLImageElement>();
const inflightDataUrlFetches = new Set<string>();

let persistTimerId: ReturnType<typeof setTimeout> | null = null;

function isSafeInlineImageDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 32 &&
    value.length <= MAX_SINGLE_LOGO_DATA_URL_CHARS &&
    /^data:image\/(?:png|webp|jpeg|jpg|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/i.test(
      value,
    )
  );
}

function setBoundedMapEntry<K, V>(map: Map<K, V>, key: K, value: V, maxEntries: number): void {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, value);
}

function retainDecodedImage(src: string): void {
  if (typeof Image === 'undefined' || !src) return;
  if (preloadedImageCache.has(src)) {
    const existing = preloadedImageCache.get(src)!;
    preloadedImageCache.delete(src);
    preloadedImageCache.set(src, existing);
    return;
  }
  if (preloadedImageCache.size >= MAX_LOGO_CACHE_ENTRIES) {
    const oldestKey = preloadedImageCache.keys().next().value;
    if (oldestKey !== undefined) {
      preloadedImageCache.delete(oldestKey);
    }
  }
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'sync';
  img.src = src;
  preloadedImageCache.set(src, img);
}

function flushPersistLogoCache(): void {
  persistTimerId = null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    let totalDataChars = 0;
    const entries: Array<[string, string, string?]> = [];
    for (const [key, url] of resolvedLogoCache.entries()) {
      const dataUrl = logoDataUrlCache.get(url);
      if (dataUrl && totalDataChars + dataUrl.length <= MAX_TOTAL_DATA_URL_CHARS) {
        totalDataChars += dataUrl.length;
        entries.push([key, url, dataUrl]);
      } else {
        entries.push([key, url]);
      }
    }
    const now = Date.now();
    const failed: Array<[string, number]> = [];
    for (const [key, ts] of failedLogoCache.entries()) {
      if (now - ts < FAILED_LOGO_TTL_MS) {
        failed.push([key, ts]);
      }
    }
    const payload: PersistedLogoCachePayload = { v: 2, entries, failed };
    try {
      window.localStorage.setItem(PERSISTENT_LOGO_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Quota fallback: store lightweight resolved URL index without inline base64 payloads
      const slimPayload: PersistedLogoCachePayload = {
        v: 2,
        entries: entries.map(([k, u]) => [k, u]),
        failed,
      };
      window.localStorage.setItem(PERSISTENT_LOGO_CACHE_KEY, JSON.stringify(slimPayload));
    }
  } catch {
    // Ignore storage errors in restricted/test contexts
  }
}

function schedulePersistLogoCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (persistTimerId !== null) return;
  persistTimerId = setTimeout(flushPersistLogoCache, 220);
}

function hydratePersistentLogoCache(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(PERSISTENT_LOGO_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<PersistedLogoCachePayload>;
    if (parsed?.v !== 2 || !Array.isArray(parsed.entries)) return;

    const now = Date.now();
    if (Array.isArray(parsed.failed)) {
      for (const item of parsed.failed.slice(-MAX_LOGO_CACHE_ENTRIES)) {
        if (
          Array.isArray(item) &&
          typeof item[0] === 'string' &&
          typeof item[1] === 'number' &&
          now - item[1] < FAILED_LOGO_TTL_MS
        ) {
          setBoundedMapEntry(failedLogoCache, item[0], item[1], MAX_LOGO_CACHE_ENTRIES);
        }
      }
    }

    for (const entry of parsed.entries.slice(-MAX_LOGO_CACHE_ENTRIES)) {
      if (!Array.isArray(entry)) continue;
      const [key, url, dataUrl] = entry;
      if (typeof key !== 'string' || !key || typeof url !== 'string' || !isSafeHttpUrl(url)) {
        continue;
      }
      setBoundedMapEntry(resolvedLogoCache, key, url, MAX_LOGO_CACHE_ENTRIES);
      if (isSafeInlineImageDataUrl(dataUrl)) {
        setBoundedMapEntry(logoDataUrlCache, url, dataUrl, MAX_LOGO_CACHE_ENTRIES);
      }
    }
  } catch {
    // Ignore malformed cache payloads
  }
}

hydratePersistentLogoCache();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function captureLogoDataUrlAsync(url: string): Promise<void> {
  if (
    typeof window === 'undefined' ||
    typeof fetch !== 'function' ||
    !isSafeHttpUrl(url) ||
    logoDataUrlCache.has(url) ||
    inflightDataUrlFetches.has(url)
  ) {
    return;
  }
  if (inflightDataUrlFetches.size >= MAX_LOGO_CACHE_ENTRIES) {
    const first = inflightDataUrlFetches.values().next().value;
    if (first !== undefined) inflightDataUrlFetches.delete(first);
  }
  inflightDataUrlFetches.add(url);

  try {
    const response = await fetch(url, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'force-cache',
    });
    if (!response.ok) return;
    const rawType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (rawType && !rawType.startsWith('image/')) return;

    const blob = await response.blob();
    if (blob.size <= 32 || blob.size > 256 * 1024) return;

    let dataUrl: string | null = null;
    const effectiveMime = (blob.type || rawType || 'image/png').split(';')[0].trim().toLowerCase();

    if (
      blob.size <= 9 * 1024 &&
      /^image\/(?:png|webp|jpeg|jpg|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/i.test(
        effectiveMime,
      )
    ) {
      const buffer = await blob.arrayBuffer();
      const candidate = `data:${effectiveMime};base64,${bytesToBase64(new Uint8Array(buffer))}`;
      if (isSafeInlineImageDataUrl(candidate)) {
        dataUrl = candidate;
      }
    } else if (typeof createImageBitmap === 'function' && typeof document !== 'undefined') {
      const bitmap = await createImageBitmap(blob);
      try {
        if (bitmap.width > 1 && bitmap.height > 1) {
          const maxDim = 64;
          const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
          const targetW = Math.max(16, Math.round(bitmap.width * scale));
          const targetH = Math.max(16, Math.round(bitmap.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(bitmap, 0, 0, targetW, targetH);
            const webp = canvas.toDataURL('image/webp', 0.86);
            const encoded = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
            if (isSafeInlineImageDataUrl(encoded)) {
              dataUrl = encoded;
            }
          }
        }
      } finally {
        bitmap.close();
      }
    }

    if (dataUrl) {
      setBoundedMapEntry(logoDataUrlCache, url, dataUrl, MAX_LOGO_CACHE_ENTRIES);
      retainDecodedImage(dataUrl);
      schedulePersistLogoCache();
    }
  } catch {
    // Non-CORS origins still retain their winning resolved URL in localStorage
  } finally {
    inflightDataUrlFetches.delete(url);
  }
}

export function getResolvedLogoCache(key: string): string | undefined {
  const value = resolvedLogoCache.get(key);
  if (value !== undefined) {
    // Refresh recency for LRU eviction
    resolvedLogoCache.delete(key);
    resolvedLogoCache.set(key, value);
  }
  return value;
}

export function setResolvedLogoCache(key: string, url: string): void {
  failedLogoCache.delete(key);
  setBoundedMapEntry(resolvedLogoCache, key, url, MAX_LOGO_CACHE_ENTRIES);
  const inlineSrc = logoDataUrlCache.get(url);
  retainDecodedImage(inlineSrc ?? url);
  schedulePersistLogoCache();
  if (!inlineSrc) {
    void captureLogoDataUrlAsync(url);
  }
}

export function getResolvedLogoCacheSize(): number {
  return resolvedLogoCache.size;
}

function isKnownFailedCandidatesKey(key: string): boolean {
  if (!key) return false;
  const ts = failedLogoCache.get(key);
  if (ts === undefined) return false;
  if (Date.now() - ts >= FAILED_LOGO_TTL_MS) {
    failedLogoCache.delete(key);
    return false;
  }
  return true;
}

function markCandidatesExhausted(key: string): void {
  if (!key) return;
  setBoundedMapEntry(failedLogoCache, key, Date.now(), MAX_LOGO_CACHE_ENTRIES);
  schedulePersistLogoCache();
}

/**
 * Pre-decodes all cached logos across desktops so workspace switches paint immediately.
 */
export function warmDesktopLogos(desktops: DesktopSpace[]): void {
  for (const desk of desktops) {
    for (const widget of Object.values(desk.widgets)) {
      const cfg = widget.config;
      if (widget.type === 'shortcut') {
        const candidates = buildLogoCandidates(
          typeof cfg.url === 'string' ? cfg.url : '',
          cfg.iconMode === 'custom-url' || cfg.iconMode === 'monogram' ? cfg.iconMode : 'auto',
          typeof cfg.customIconUrl === 'string' ? cfg.customIconUrl : '',
        );
        const cached = getResolvedLogoCache(candidates.join('|'));
        if (cached) {
          retainDecodedImage(logoDataUrlCache.get(cached) ?? cached);
        }
      } else if (widget.type === 'icon-folder' || widget.type === 'icon-grid') {
        const items = Array.isArray(cfg.items) ? cfg.items : [];
        for (const rawItem of items) {
          if (!rawItem || typeof rawItem !== 'object') continue;
          const item = rawItem as Record<string, unknown>;
          const candidates = buildLogoCandidates(
            typeof item.url === 'string' ? item.url : '',
            item.iconMode === 'custom-url' || item.iconMode === 'monogram'
              ? item.iconMode
              : 'auto',
            typeof item.customIconUrl === 'string' ? item.customIconUrl : '',
          );
          const cached = getResolvedLogoCache(candidates.join('|'));
          if (cached) {
            retainDecodedImage(logoDataUrlCache.get(cached) ?? cached);
          }
        }
      }
    }
  }
}

interface LogoLoadState {
  index: number;
  loadedUrl: string | null;
  fromCache: boolean;
}

function getInitialLogoState(candidates: string[], candidatesKey: string): LogoLoadState {
  if (candidates.length === 0) {
    return { index: 0, loadedUrl: null, fromCache: false };
  }
  const cached = getResolvedLogoCache(candidatesKey) ?? null;
  if (cached) {
    const idx = candidates.indexOf(cached);
    if (idx !== -1) {
      retainDecodedImage(logoDataUrlCache.get(cached) ?? cached);
      return { index: idx, loadedUrl: cached, fromCache: true };
    }
  }
  if (isKnownFailedCandidatesKey(candidatesKey)) {
    return { index: candidates.length, loadedUrl: null, fromCache: false };
  }
  return { index: 0, loadedUrl: null, fromCache: false };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 14;
  const g = parseInt(clean.slice(2, 4), 16) || 165;
  const b = parseInt(clean.slice(4, 6), 16) || 233;
  return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})`;
}

/**
 * Computes a light, theme-proportional shadow for SiteLogo tiles.
 * Scales smoothly with `glassMode` and `iconOpacity`, and stays flat inside mini/container slots.
 */
export function computeSiteLogoShadow(params: {
  isMini: boolean;
  elevated: boolean;
  neonGlow: boolean;
  useSolidBg: boolean;
  bgColor: string;
  iconOpacity: number;
  glassMode: GlassMode;
}): string {
  const { isMini, elevated, neonGlow, useSolidBg, bgColor, iconOpacity, glassMode } = params;
  if (isMini || !elevated) {
    return 'none';
  }

  const opacityScale = Math.max(0.35, Math.min(1, iconOpacity / 100));
  const modeBaseAlpha =
    glassMode === 'light-frost' ? 0.11 : glassMode === 'crystal' ? 0.15 : 0.2;
  const dropAlpha = Number((modeBaseAlpha * opacityScale).toFixed(3));
  const dropRgb = glassMode === 'light-frost' ? '15, 23, 42' : '0, 0, 0';

  if (neonGlow) {
    return `0 0 18px ${hexToRgba(bgColor, 0.38 * opacityScale)}, 0 3px 10px rgba(${dropRgb}, ${dropAlpha})`;
  }

  if (useSolidBg) {
    return `0 3px 10px ${hexToRgba(bgColor, (modeBaseAlpha + 0.04) * opacityScale)}, 0 1px 3px rgba(${dropRgb}, ${Number((dropAlpha * 0.65).toFixed(3))})`;
  }

  return `0 2px 8px rgba(${dropRgb}, ${dropAlpha})`;
}

export function SiteLogo({
  name,
  url,
  iconMode,
  customIconUrl,
  iconText = '',
  textColor = '#ffffff',
  bgColor,
  iconOpacity = 92,
  tintLogoBackground,
  iconShape,
  size = 'md',
  glassMode = 'dark-frost',
  elevated = true,
  neonGlow = false,
  className,
  onStatusChange,
}: SiteLogoProps) {
  const candidates = useMemo(
    () => buildLogoCandidates(url, iconMode, customIconUrl),
    [url, iconMode, customIconUrl],
  );
  const candidatesKey = candidates.join('|');
  const displayMonogram = useMemo(() => {
    const custom = iconText.trim();
    if (custom) {
      return Array.from(custom).slice(0, 6).join('');
    }
    return extractInitialChar(name, url);
  }, [iconText, name, url]);
  const monogramCount = useMemo(() => Array.from(displayMonogram).length, [displayMonogram]);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [logoState, setLogoState] = useState(() => getInitialLogoState(candidates, candidatesKey));
  const prevCandidatesKeyRef = useRef(candidatesKey);

  useEffect(() => {
    if (prevCandidatesKeyRef.current === candidatesKey) return;
    prevCandidatesKeyRef.current = candidatesKey;
    setLogoState(getInitialLogoState(candidates, candidatesKey));
  }, [candidates, candidatesKey]);

  const activeCandidate = candidates[logoState.index] ?? null;
  const showingLogo = Boolean(activeCandidate && logoState.loadedUrl === activeCandidate);
  const inlineDataSrc = activeCandidate ? logoDataUrlCache.get(activeCandidate) : undefined;
  const renderImgSrc = inlineDataSrc ?? activeCandidate;

  // Avoid flashing high-contrast colored monogram during the first 180ms of a cold probe
  const [graceElapsed, setGraceElapsed] = useState(
    () => !activeCandidate || showingLogo || candidates.length === 0,
  );

  useEffect(() => {
    if (!activeCandidate || showingLogo) {
      setGraceElapsed(true);
      return;
    }
    setGraceElapsed(false);
    const timer = window.setTimeout(() => {
      setGraceElapsed(true);
    }, MONOGRAM_GRACE_MS);
    return () => window.clearTimeout(timer);
  }, [activeCandidate, showingLogo, candidatesKey]);

  // If the browser already has the favicon in memory cache, mark it loaded before first paint.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!activeCandidate || showingLogo || !img || !img.complete) return;
    if (img.naturalWidth > 1 && img.naturalHeight > 1) {
      setResolvedLogoCache(candidatesKey, activeCandidate);
      setLogoState((prev) =>
        prev.loadedUrl === activeCandidate
          ? prev
          : { ...prev, loadedUrl: activeCandidate, fromCache: true },
      );
    }
  }, [activeCandidate, candidatesKey, showingLogo]);

  useEffect(() => {
    onStatusChange?.(showingLogo ? 'logo' : 'monogram');
  }, [showingLogo, onStatusChange]);

  useEffect(() => {
    if (!activeCandidate || showingLogo) return;
    const timer = window.setTimeout(() => {
      setLogoState((prev) => {
        const nextIndex = prev.index + 1;
        if (nextIndex >= candidates.length) {
          markCandidatesExhausted(candidatesKey);
        }
        return { index: nextIndex, loadedUrl: null, fromCache: false };
      });
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [activeCandidate, showingLogo, candidates.length, candidatesKey]);

  const shape = SHAPE_STYLES[iconShape];
  const isMini = size === 'xxs' || size === 'xs';
  const radiusClass =
    iconShape === 'squircle'
      ? size === 'xxs'
        ? 'rounded-[4px]'
        : size === 'xs'
          ? 'rounded-[7px]'
          : shape.className
      : shape.className;
  const alpha = Math.max(0.2, Math.min(1, iconOpacity / 100));
  const showMonogramFallback = !showingLogo && (!activeCandidate || graceElapsed);
  const useSolidBg = showMonogramFallback || tintLogoBackground;
  const isCustomImage = iconMode === 'custom-url' && showingLogo;

  const boxShadow = computeSiteLogoShadow({
    isMini,
    elevated,
    neonGlow,
    useSolidBg,
    bgColor,
    iconOpacity,
    glassMode,
  });

  return (
    <div
      style={{
        background: useSolidBg
          ? `linear-gradient(145deg, ${hexToRgba(bgColor, alpha)} 0%, ${hexToRgba(
              bgColor,
              Math.max(0.2, alpha * 0.78),
            )} 100%)`
          : `rgba(255, 255, 255, ${alpha})`,
        clipPath: shape.clipPath,
        boxShadow,
        borderColor: neonGlow ? hexToRgba(bgColor, 0.75) : undefined,
      }}
      className={cn(
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden font-semibold text-white',
        !logoState.fromCache && 'transition-colors duration-150',
        neonGlow
          ? 'border'
          : !useSolidBg
            ? 'ring-1 ring-inset ring-black/[0.06]'
            : 'ring-1 ring-inset ring-white/15',
        SIZE_CLASSES[size],
        radiusClass,
        className,
      )}
    >
      {showMonogramFallback ? (
        <span
          aria-hidden="true"
          style={{
            color: /^#[0-9a-fA-F]{6}$/.test(textColor) ? textColor : '#ffffff',
            fontSize:
              monogramCount >= 4
                ? '0.46em'
                : monogramCount === 3
                  ? '0.58em'
                  : monogramCount === 2
                    ? '0.74em'
                    : undefined,
          }}
          className="max-w-[90%] truncate px-0.5 text-center leading-none tracking-tight"
        >
          {displayMonogram}
        </span>
      ) : null}

      {activeCandidate && renderImgSrc ? (
        <img
          ref={imgRef}
          key={activeCandidate}
          src={renderImgSrc}
          alt=""
          referrerPolicy="no-referrer"
          decoding="sync"
          loading="eager"
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
              if (resolvedLogoCache.get(candidatesKey) === activeCandidate) {
                resolvedLogoCache.delete(candidatesKey);
                schedulePersistLogoCache();
              }
              setLogoState((prev) => {
                const nextIndex = prev.index + 1;
                if (nextIndex >= candidates.length) {
                  markCandidatesExhausted(candidatesKey);
                }
                return { index: nextIndex, loadedUrl: null, fromCache: false };
              });
              return;
            }
            setResolvedLogoCache(candidatesKey, activeCandidate);
            setLogoState((prev) =>
              prev.loadedUrl === activeCandidate
                ? prev
                : { ...prev, loadedUrl: activeCandidate, fromCache: prev.fromCache },
            );
          }}
          onError={() => {
            if (inlineDataSrc && activeCandidate) {
              // Corrupted inline DataURL: drop DataURL and retry raw candidate URL
              logoDataUrlCache.delete(activeCandidate);
              schedulePersistLogoCache();
              setLogoState((prev) => ({ ...prev, fromCache: false }));
              return;
            }
            const wasCachedHit = resolvedLogoCache.get(candidatesKey) === activeCandidate;
            if (wasCachedHit) {
              resolvedLogoCache.delete(candidatesKey);
              schedulePersistLogoCache();
            }
            setLogoState((prev) => {
              // If a previously cached non-zero index failed, restart probe from candidate 0 (skipping the failed index if 0)
              const nextIndex = wasCachedHit && prev.index > 0 ? 0 : prev.index + 1;
              if (nextIndex >= candidates.length) {
                markCandidatesExhausted(candidatesKey);
              }
              return { index: nextIndex, loadedUrl: null, fromCache: false };
            });
          }}
          className={cn(
            'absolute inset-0 h-full w-full',
            !logoState.fromCache && 'transition-opacity duration-150',
            isCustomImage
              ? 'object-cover p-0'
              : cn(
                  'object-contain',
                  size === 'xxs'
                    ? 'p-0.5'
                    : size === 'xs'
                      ? 'p-[3px]'
                      : iconShape === 'circle'
                        ? 'p-2'
                        : 'p-1.5',
                ),
            showingLogo ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />
      ) : null}
    </div>
  );
}
