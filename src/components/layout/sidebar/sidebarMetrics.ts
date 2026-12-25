import { useEffect, useState } from 'react';
import type { SidebarConfig, SidebarPosition } from '@/types/schema';

export const MIN_SIDEBAR_PX = 56;

export const DEFAULT_SIDEBAR_CONFIG: SidebarConfig = {
  position: 'left',
  defaultExpanded: true,
  widthPx: 72,
};

export function resolveSidebarConfig(sidebar?: Partial<SidebarConfig> | null): SidebarConfig {
  return {
    position: sidebar?.position ?? DEFAULT_SIDEBAR_CONFIG.position,
    defaultExpanded: sidebar?.defaultExpanded ?? DEFAULT_SIDEBAR_CONFIG.defaultExpanded,
    widthPx:
      typeof sidebar?.widthPx === 'number' && Number.isFinite(sidebar.widthPx)
        ? sidebar.widthPx
        : DEFAULT_SIDEBAR_CONFIG.widthPx,
  };
}

export function getMaxSidebarPx(
  position: SidebarPosition,
  viewportWidth: number,
  viewportHeight: number,
): number {
  const isHorizontal = position === 'top' || position === 'bottom';
  const axisSize = isHorizontal ? viewportHeight : viewportWidth;
  return Math.max(MIN_SIDEBAR_PX, Math.floor(axisSize / 8));
}

export function clampSidebarSize(
  px: number,
  position: SidebarPosition,
  viewportWidth: number,
  viewportHeight: number,
): number {
  const maxPx = getMaxSidebarPx(position, viewportWidth, viewportHeight);
  return Math.round(Math.max(MIN_SIDEBAR_PX, Math.min(maxPx, px)));
}

export function getPopoverSide(position: SidebarPosition): 'right' | 'left' | 'bottom' | 'top' {
  switch (position) {
    case 'right':
      return 'left';
    case 'top':
      return 'bottom';
    case 'bottom':
      return 'top';
    default:
      return 'right';
  }
}

export function useViewportSize() {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return size;
}
