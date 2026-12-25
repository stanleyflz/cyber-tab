import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { buildLogoCandidates, extractInitialChar } from './logoResolver';
import type { ShortcutIconMode, ShortcutShape, ShortcutSize } from './schema';

export type LogoRenderSize = ShortcutSize | 'xxs' | 'xs';

interface SiteLogoProps {
  name: string;
  url: string;
  iconMode: ShortcutIconMode;
  customIconUrl: string;
  bgColor: string;
  iconOpacity?: number;
  tintLogoBackground: boolean;
  iconShape: ShortcutShape;
  size?: LogoRenderSize;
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

const SHAPE_STYLES: Record<ShortcutShape, { className: string; clipPath?: string }> = {
  squircle: { className: 'rounded-[18px]' },
  circle: { className: 'rounded-full' },
  'tech-cut': {
    className: 'rounded-md',
    clipPath: 'polygon(18% 0%, 100% 0%, 100% 82%, 82% 100%, 0% 100%, 0% 18%)',
  },
};

const LOAD_TIMEOUT_MS = 4000;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 14;
  const g = parseInt(clean.slice(2, 4), 16) || 165;
  const b = parseInt(clean.slice(4, 6), 16) || 233;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function SiteLogo({
  name,
  url,
  iconMode,
  customIconUrl,
  bgColor,
  iconOpacity = 92,
  tintLogoBackground,
  iconShape,
  size = 'md',
  neonGlow = false,
  className,
  onStatusChange,
}: SiteLogoProps) {
  const candidates = useMemo(
    () => buildLogoCandidates(url, iconMode, customIconUrl),
    [url, iconMode, customIconUrl],
  );
  const candidatesKey = candidates.join('|');
  const initialChar = useMemo(() => extractInitialChar(name, url), [name, url]);

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  useEffect(() => {
    setCandidateIndex(0);
    setLoadedUrl(null);
  }, [candidatesKey]);

  const activeCandidate = candidates[candidateIndex] ?? null;
  const showingLogo = Boolean(activeCandidate && loadedUrl === activeCandidate);

  useEffect(() => {
    onStatusChange?.(showingLogo ? 'logo' : 'monogram');
  }, [showingLogo, onStatusChange]);

  useEffect(() => {
    if (!activeCandidate || loadedUrl === activeCandidate) return;
    const timer = window.setTimeout(() => {
      setCandidateIndex((prev) => prev + 1);
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [activeCandidate, loadedUrl]);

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

  const boxShadow = isMini
    ? 'inset 0 1px 0 rgba(255,255,255,0.22)'
    : neonGlow
      ? `inset 0 1px 0 rgba(255,255,255,0.3), 0 0 26px ${hexToRgba(bgColor, 0.55)}, 0 10px 24px rgba(0,0,0,0.45)`
      : useSolidBg
        ? `inset 0 1px 0 rgba(255,255,255,0.28), 0 10px 22px ${hexToRgba(bgColor, 0.34)}`
        : 'inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 24px rgba(0,0,0,0.45)';

  return (
    <div
      style={{
        background: useSolidBg
          ? `linear-gradient(145deg, ${hexToRgba(bgColor, alpha)} 0%, ${hexToRgba(
              bgColor,
              Math.max(0.2, alpha * 0.72),
            )} 100%)`
          : `rgba(15, 23, 42, ${Math.max(0.28, alpha * 0.76)})`,
        clipPath: shape.clipPath,
        boxShadow,
        borderColor: neonGlow ? hexToRgba(bgColor, 0.75) : undefined,
      }}
      className={cn(
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden border border-white/20 font-semibold text-white backdrop-blur-md transition-all duration-200',
        SIZE_CLASSES[size],
        radiusClass,
        className,
      )}
    >
      {!showingLogo ? (
        <span aria-hidden="true" className="leading-none drop-shadow-sm">
          {initialChar}
        </span>
      ) : null}

      {activeCandidate ? (
        <img
          key={activeCandidate}
          src={activeCandidate}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
              setCandidateIndex((prev) => prev + 1);
              return;
            }
            setLoadedUrl(activeCandidate);
          }}
          onError={() => {
            setCandidateIndex((prev) => prev + 1);
          }}
          className={cn(
            'absolute inset-0 h-full w-full object-contain transition-opacity duration-200',
            size === 'xxs'
              ? 'p-0.5'
              : size === 'xs'
                ? 'p-1'
                : iconShape === 'circle'
                  ? 'p-2.5'
                  : 'p-2',
            showingLogo ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />
      ) : null}
    </div>
  );
}
