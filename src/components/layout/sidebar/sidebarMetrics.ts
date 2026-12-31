import type { SidebarConfig, SidebarPosition } from '@/types/schema';
import { useViewport } from '@/lib/viewport';

export const MIN_SIDEBAR_PX = 56;
export const DESKTOP_TARGET_COL_WIDTH = 78;

export function computeDesktopCanvasMaxWidth(
  gridCols: number,
  gap: number,
  horizontalPadding: number,
): number {
  const innerWidth = gridCols * DESKTOP_TARGET_COL_WIDTH + Math.max(0, gridCols - 1) * gap;
  return Math.min(1680, innerWidth + horizontalPadding);
}

export function computeGridBreakpoints(
  gridCols: number,
  gap: number,
): { lg: number; md: number; sm: number; xs: number } {
  const targetInner = Math.min(
    1600,
    gridCols * DESKTOP_TARGET_COL_WIDTH + Math.max(0, gridCols - 1) * gap,
  );
  const lg = Math.max(660, Math.min(1080, targetInner - 16));
  const md = Math.max(636, Math.min(820, lg - 24));
  return { lg, md, sm: 616, xs: 0 };
}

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
  const { width, height } = useViewport();
  return { width, height };
}
