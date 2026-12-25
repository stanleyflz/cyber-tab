import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildLogoCandidates, extractInitialChar, type LogoIconMode } from '@/lib/logoResolver';
import { cn } from '@/lib/utils';
import type { GlassMode } from '@/types/schema';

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

const LOAD_TIMEOUT_MS = 4000;
export const MAX_LOGO_CACHE_ENTRIES = 256;

/**
 * Bounded O(1) LRU in-memory cache of resolved logo URLs keyed by candidate list.
 * Prevents icons from flashing back to monogram placeholders every time
 * desktops unmount/remount during workspace switches, while capping memory usage.
 */
const resolvedLogoCache = new Map<string, string>();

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
  if (resolvedLogoCache.has(key)) {
    resolvedLogoCache.delete(key);
  } else if (resolvedLogoCache.size >= MAX_LOGO_CACHE_ENTRIES) {
    const oldestKey = resolvedLogoCache.keys().next().value;
    if (oldestKey !== undefined) {
      resolvedLogoCache.delete(oldestKey);
    }
  }
  resolvedLogoCache.set(key, url);
}

export function getResolvedLogoCacheSize(): number {
  return resolvedLogoCache.size;
}

function getInitialLogoState(candidates: string[], candidatesKey: string) {
  const cached = getResolvedLogoCache(candidatesKey) ?? null;
  if (cached) {
    const idx = candidates.indexOf(cached);
    if (idx !== -1) {
      return { index: idx, loadedUrl: cached };
    }
  }
  return { index: 0, loadedUrl: null as string | null };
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

  useEffect(() => {
    setLogoState(getInitialLogoState(candidates, candidatesKey));
  }, [candidates, candidatesKey]);

  const activeCandidate = candidates[logoState.index] ?? null;
  const showingLogo = Boolean(activeCandidate && logoState.loadedUrl === activeCandidate);

  // If the browser already has the favicon in memory cache, mark it loaded before first paint.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!activeCandidate || showingLogo || !img || !img.complete) return;
    if (img.naturalWidth > 1 && img.naturalHeight > 1) {
      setResolvedLogoCache(candidatesKey, activeCandidate);
      setLogoState((prev) =>
        prev.loadedUrl === activeCandidate ? prev : { ...prev, loadedUrl: activeCandidate },
      );
    }
  }, [activeCandidate, candidatesKey, showingLogo]);

  useEffect(() => {
    onStatusChange?.(showingLogo ? 'logo' : 'monogram');
  }, [showingLogo, onStatusChange]);

  useEffect(() => {
    if (!activeCandidate || showingLogo) return;
    const timer = window.setTimeout(() => {
      setLogoState((prev) => ({ index: prev.index + 1, loadedUrl: null }));
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [activeCandidate, showingLogo]);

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
  const useSolidBg = !showingLogo || tintLogoBackground;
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
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden font-semibold text-white transition-colors duration-200',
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
      {!showingLogo ? (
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

      {activeCandidate ? (
        <img
          ref={imgRef}
          key={activeCandidate}
          src={activeCandidate}
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
              if (resolvedLogoCache.get(candidatesKey) === activeCandidate) {
                resolvedLogoCache.delete(candidatesKey);
              }
              setLogoState((prev) => ({ index: prev.index + 1, loadedUrl: null }));
              return;
            }
            setResolvedLogoCache(candidatesKey, activeCandidate);
            setLogoState((prev) =>
              prev.loadedUrl === activeCandidate ? prev : { ...prev, loadedUrl: activeCandidate },
            );
          }}
          onError={() => {
            if (resolvedLogoCache.get(candidatesKey) === activeCandidate) {
              resolvedLogoCache.delete(candidatesKey);
            }
            setLogoState((prev) => ({ index: prev.index + 1, loadedUrl: null }));
          }}
          className={cn(
            'absolute inset-0 h-full w-full transition-opacity duration-150',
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
