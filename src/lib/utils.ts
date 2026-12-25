import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AccentColor, GlassMode, WidgetBlurMode } from '@/types/schema';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface AccentPalette {
  id: AccentColor;
  hex: string;
  ring: string;
  borderActive: string;
  glow: string;
  text: string;
  bgSoft: string;
  dot: string;
  primaryBtn: string;
  lightText: string;
  lightBgSoft: string;
  lightBorderActive: string;
  lightPrimaryBtn: string;
}

export const ACCENT_PALETTES: Record<AccentColor, AccentPalette> = {
  sky: {
    id: 'sky',
    hex: '#38bdf8',
    ring: 'focus-visible:ring-sky-400/60',
    borderActive: 'border-sky-300/60',
    glow: 'shadow-[0_8px_30px_rgba(56,189,248,0.14)]',
    text: 'text-sky-300',
    bgSoft: 'bg-sky-400/15',
    dot: 'bg-sky-400',
    primaryBtn: 'bg-sky-400/20 text-sky-100 border-sky-300/45 hover:bg-sky-400/30',
    lightText: 'text-sky-700',
    lightBgSoft: 'bg-sky-500/12',
    lightBorderActive: 'border-sky-500/35',
    lightPrimaryBtn:
      'bg-sky-500/15 text-sky-700 border-sky-500/35 hover:bg-sky-500/25 hover:border-sky-500/55',
  },
  cyan: {
    id: 'cyan',
    hex: '#67e8f9',
    ring: 'focus-visible:ring-cyan-300/60',
    borderActive: 'border-cyan-200/55',
    glow: 'shadow-[0_8px_30px_rgba(103,232,249,0.12)]',
    text: 'text-cyan-200',
    bgSoft: 'bg-cyan-300/15',
    dot: 'bg-cyan-300',
    primaryBtn: 'bg-cyan-300/20 text-cyan-50 border-cyan-200/45 hover:bg-cyan-300/30',
    lightText: 'text-cyan-700',
    lightBgSoft: 'bg-cyan-500/12',
    lightBorderActive: 'border-cyan-500/35',
    lightPrimaryBtn:
      'bg-cyan-500/15 text-cyan-700 border-cyan-500/35 hover:bg-cyan-500/25 hover:border-cyan-500/55',
  },
  violet: {
    id: 'violet',
    hex: '#a78bfa',
    ring: 'focus-visible:ring-violet-300/60',
    borderActive: 'border-violet-300/55',
    glow: 'shadow-[0_8px_30px_rgba(167,139,250,0.14)]',
    text: 'text-violet-300',
    bgSoft: 'bg-violet-400/15',
    dot: 'bg-violet-400',
    primaryBtn: 'bg-violet-400/20 text-violet-100 border-violet-300/45 hover:bg-violet-400/30',
    lightText: 'text-violet-700',
    lightBgSoft: 'bg-violet-500/12',
    lightBorderActive: 'border-violet-500/35',
    lightPrimaryBtn:
      'bg-violet-500/15 text-violet-700 border-violet-500/35 hover:bg-violet-500/25 hover:border-violet-500/55',
  },
  emerald: {
    id: 'emerald',
    hex: '#34d399',
    ring: 'focus-visible:ring-emerald-300/60',
    borderActive: 'border-emerald-300/55',
    glow: 'shadow-[0_8px_30px_rgba(52,211,153,0.13)]',
    text: 'text-emerald-300',
    bgSoft: 'bg-emerald-400/15',
    dot: 'bg-emerald-400',
    primaryBtn: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/45 hover:bg-emerald-400/30',
    lightText: 'text-emerald-700',
    lightBgSoft: 'bg-emerald-500/12',
    lightBorderActive: 'border-emerald-500/35',
    lightPrimaryBtn:
      'bg-emerald-500/15 text-emerald-700 border-emerald-500/35 hover:bg-emerald-500/25 hover:border-emerald-500/55',
  },
  amber: {
    id: 'amber',
    hex: '#fbbf24',
    ring: 'focus-visible:ring-amber-300/60',
    borderActive: 'border-amber-300/55',
    glow: 'shadow-[0_8px_30px_rgba(251,191,36,0.12)]',
    text: 'text-amber-300',
    bgSoft: 'bg-amber-400/15',
    dot: 'bg-amber-400',
    primaryBtn: 'bg-amber-400/20 text-amber-100 border-amber-300/45 hover:bg-amber-400/30',
    lightText: 'text-amber-700',
    lightBgSoft: 'bg-amber-500/12',
    lightBorderActive: 'border-amber-500/35',
    lightPrimaryBtn:
      'bg-amber-500/15 text-amber-700 border-amber-500/35 hover:bg-amber-500/25 hover:border-amber-500/55',
  },
  rose: {
    id: 'rose',
    hex: '#fb7185',
    ring: 'focus-visible:ring-rose-300/60',
    borderActive: 'border-rose-300/55',
    glow: 'shadow-[0_8px_30px_rgba(251,113,133,0.13)]',
    text: 'text-rose-300',
    bgSoft: 'bg-rose-400/15',
    dot: 'bg-rose-400',
    primaryBtn: 'bg-rose-400/20 text-rose-100 border-rose-300/45 hover:bg-rose-400/30',
    lightText: 'text-rose-700',
    lightBgSoft: 'bg-rose-500/12',
    lightBorderActive: 'border-rose-500/35',
    lightPrimaryBtn:
      'bg-rose-500/15 text-rose-700 border-rose-500/35 hover:bg-rose-500/25 hover:border-rose-500/55',
  },
};

export const BLUR_MODE_TO_PX: Record<WidgetBlurMode, number> = {
  none: 0,
  sm: 8,
  md: 16,
  xl: 28,
};

export interface GlassSurfaceStyle {
  backgroundColor: string;
  backdropFilter: string;
  WebkitBackdropFilter: string;
  borderColor: string;
  boxShadow: string;
  isLight: boolean;
}

/**
 * Generates adjustable frosted glass inline styles for cards, docks, and containers.
 */
export function getGlassSurfaceStyle(
  glassMode: GlassMode,
  opacityPercent: number,
  blurPx: number,
  options?: { showBorder?: boolean },
): GlassSurfaceStyle {
  const showBorder = options?.showBorder ?? true;
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  const safeBlur = Math.max(0, Math.min(40, blurPx));
  const filter = safeBlur > 0 ? `blur(${safeBlur}px) saturate(145%)` : 'none';

  if (glassMode === 'light-frost') {
    return {
      backgroundColor: `rgba(255, 255, 255, ${alpha * 0.72})`,
      backdropFilter: filter,
      WebkitBackdropFilter: filter,
      borderColor: showBorder ? 'rgba(255, 255, 255, 0.36)' : 'transparent',
      boxShadow:
        alpha > 0 ? '0 8px 32px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255,255,255,0.45)' : 'none',
      isLight: true,
    };
  }

  if (glassMode === 'crystal') {
    return {
      backgroundColor: `rgba(15, 23, 42, ${alpha * 0.42})`,
      backdropFilter: filter,
      WebkitBackdropFilter: filter,
      borderColor: showBorder ? 'rgba(255, 255, 255, 0.28)' : 'transparent',
      boxShadow:
        alpha > 0 || showBorder
          ? '0 10px 34px rgba(2, 6, 23, 0.18), inset 0 1px 0 rgba(255,255,255,0.28)'
          : 'none',
      isLight: false,
    };
  }

  // Default: dark-frost
  return {
    backgroundColor: `rgba(15, 23, 42, ${alpha * 0.88})`,
    backdropFilter: filter,
    WebkitBackdropFilter: filter,
    borderColor: showBorder ? 'rgba(255, 255, 255, 0.16)' : 'transparent',
    boxShadow:
      alpha > 0 ? '0 10px 32px rgba(2, 6, 23, 0.28), inset 0 1px 0 rgba(255,255,255,0.1)' : 'none',
    isLight: false,
  };
}

/**
 * Generates theme-linked glass surface styles for floating modals (e.g., Widget Library),
 * keeping legibility floors across all 3 glass modes while responding to cardOpacity & glassBlur.
 */
export function getModalGlassSurface(
  glassMode: GlassMode,
  cardOpacity: number,
  glassBlur: number,
): GlassSurfaceStyle {
  const safeBlur = Math.max(0, Math.min(40, glassBlur));
  const filter = safeBlur > 0 ? `blur(${safeBlur}px) saturate(155%)` : 'none';

  if (glassMode === 'light-frost') {
    const alpha = Math.max(0.76, Math.min(0.95, 0.76 + (cardOpacity / 100) * 0.19));
    return {
      backgroundColor: `rgba(248, 250, 252, ${alpha})`,
      backdropFilter: filter,
      WebkitBackdropFilter: filter,
      borderColor: 'rgba(255, 255, 255, 0.72)',
      boxShadow:
        '0 24px 60px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      isLight: true,
    };
  }

  if (glassMode === 'crystal') {
    const modalOpacity = Math.max(54, Math.min(90, cardOpacity + 24));
    return getGlassSurfaceStyle('crystal', modalOpacity, safeBlur, { showBorder: true });
  }

  const modalOpacity = Math.max(76, Math.min(96, cardOpacity + 38));
  return getGlassSurfaceStyle('dark-frost', modalOpacity, safeBlur, { showBorder: true });
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
