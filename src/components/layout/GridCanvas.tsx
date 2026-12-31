import { ChevronDown, ChevronUp } from 'lucide-react';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Layout, type Layouts, Responsive } from 'react-grid-layout';
import { toast } from 'sonner';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import type {
  BreakpointKey,
  BreakpointsLayout,
  DesktopSpace,
  DesktopSwitchEffect,
  GridItemLayout,
  ThemeConfig,
  WidgetGroup,
  WidgetInstance,
} from '@/types/schema';
import { GroupContainer } from './GroupContainer';
import {
  clampSidebarSize,
  computeDesktopCanvasMaxWidth,
  computeGridBreakpoints,
  resolveSidebarConfig,
} from './sidebar/sidebarMetrics';
import { warmDesktopLogos } from '@/components/shared/SiteLogo';
import { widgetRegistry } from '@/core/registry';
import { useViewport } from '@/lib/viewport';
import { WidgetWrapper } from './WidgetWrapper';

const DESKTOP_TRANSITION_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Synchronously estimates the grid container width on Frame 0 before ResizeObserver runs,
 * preventing an initial 0px blank frame and double mount render when opening a New Tab.
 */
export function estimateInitialCanvasWidth(params: {
  viewportWidth: number;
  isMobile: boolean;
  horizontalPadding: number;
  gridCols: number;
  gap: number;
}): number {
  const { viewportWidth, isMobile, horizontalPadding, gridCols, gap } = params;
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return 0;
  }
  if (isMobile) {
    return Math.max(0, Math.round(viewportWidth - 24));
  }
  const maxOuter = computeDesktopCanvasMaxWidth(gridCols, gap, horizontalPadding);
  const outer = Math.min(viewportWidth, maxOuter);
  return Math.max(0, Math.round(outer - horizontalPadding));
}

interface DesktopGridPanelProps {
  desktopId: string;
  isActive: boolean;
  canAnimateSwitch: boolean;
  canvasWidth: number;
  cols: { lg: number; md: number; sm: number; xs: number };
  gridBreakpoints: { lg: number; md: number; sm: number; xs: number };
  theme: ThemeConfig;
  editMode: boolean;
  isMobile: boolean;
  desktopTransitionDir: 1 | -1;
  desktopSwitchEffect: DesktopSwitchEffect;
  widgets: Record<string, WidgetInstance>;
  groups: Record<string, WidgetGroup>;
  layouts: BreakpointsLayout;
  emptyTitle: string;
  emptyDesc: string;
  defaultFolderName: string;
  mergedIntoFolderMsg: string;
  addedToFolderMsg: string;
  updateLayouts: (patch: Partial<Record<BreakpointKey, GridItemLayout[]>>) => void;
  mergeWidgetsIntoFolder: (
    sourceId: string,
    targetId: string,
    defaultFolderName: string,
  ) => 'created' | 'added' | null;
  findMergeTargetAtElement: (draggedEl: HTMLElement | undefined, sourceId: string) => string | null;
}

const DesktopGridPanel = memo(function DesktopGridPanel({
  isActive,
  canAnimateSwitch,
  canvasWidth,
  cols,
  gridBreakpoints,
  theme,
  editMode,
  isMobile,
  desktopTransitionDir,
  desktopSwitchEffect,
  widgets,
  groups,
  layouts,
  emptyTitle,
  emptyDesc,
  defaultFolderName,
  mergedIntoFolderMsg,
  addedToFolderMsg,
  updateLayouts,
  mergeWidgetsIntoFolder,
  findMergeTargetAtElement,
}: DesktopGridPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const prevActiveRef = useRef(isActive);
  const hasRenderedOnceRef = useRef(false);
  const mountedGridRef = useRef(false);
  const skipNextLayoutCommitRef = useRef(false);
  const [settled, setSettled] = useState(false);
  const [draggingMergeSourceId, setDraggingMergeSourceId] = useState<string | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string | null>(null);

  const rootWidgets = useMemo(
    () => Object.values(widgets).filter((w) => !w.parentGroupId),
    [widgets],
  );
  const groupList = useMemo(() => Object.values(groups), [groups]);
  const totalItems = rootWidgets.length + groupList.length;

  const effectiveLayouts = useMemo<Layouts>(() => {
    const patchBreakpoint = (items: GridItemLayout[]): Layout[] =>
      items.map((item) => {
        const w = widgets[item.i];
        const def = w ? widgetRegistry.get(w.type) : undefined;
        if (def && def.resizable === false) {
          return { ...item, isResizable: false };
        }
        return item;
      });
    return {
      lg: patchBreakpoint(layouts.lg),
      md: patchBreakpoint(layouts.md),
      sm: patchBreakpoint(layouts.sm),
      xs: patchBreakpoint(layouts.xs),
    };
  }, [layouts, widgets]);

  useEffect(() => {
    if (settled || !isActive) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [isActive, settled]);

  useEffect(() => {
    if (!editMode) {
      setDraggingMergeSourceId(null);
      setMergeTargetId(null);
    }
  }, [editMode]);

  // Animate transform via Web Animations API when this panel becomes active after a switch,
  // keeping the DOM & loaded <img> icons mounted across switches without Backdrop Root traps.
  useLayoutEffect(() => {
    const wasActive = prevActiveRef.current;
    const isFirstPanelRender = !hasRenderedOnceRef.current;
    prevActiveRef.current = isActive;
    hasRenderedOnceRef.current = true;

    const shouldAnimate =
      canAnimateSwitch &&
      isActive &&
      (!wasActive || isFirstPanelRender) &&
      desktopSwitchEffect !== 'none';

    const el = panelRef.current;
    if (!shouldAnimate || !el || typeof el.animate !== 'function') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const enterTransform =
      desktopSwitchEffect === 'slide'
        ? isMobile
          ? `translate3d(${desktopTransitionDir > 0 ? '100%' : '-100%'}, 0, 0)`
          : `translate3d(0, ${desktopTransitionDir > 0 ? '100dvh' : '-100dvh'}, 0)`
        : isMobile
          ? `translate3d(${desktopTransitionDir * 36}px, 0, 0)`
          : `translate3d(0, ${desktopTransitionDir * 28}px, 0)`;

    const anim = el.animate(
      [{ transform: enterTransform }, { transform: 'translate3d(0, 0, 0)' }],
      {
        duration: desktopSwitchEffect === 'slide' ? 360 : 240,
        easing: DESKTOP_TRANSITION_EASE,
      },
    );
    return () => anim.cancel();
  }, [isActive, desktopSwitchEffect, desktopTransitionDir, isMobile]);

  const handleLayoutChange = useCallback(
    (_current: Layout[], allLayouts: Layouts) => {
      if (!isActive) return;
      if (!mountedGridRef.current) {
        mountedGridRef.current = true;
        return;
      }
      if (skipNextLayoutCommitRef.current) {
        skipNextLayoutCommitRef.current = false;
        return;
      }

      const patch: Partial<Record<BreakpointKey, GridItemLayout[]>> = {};
      let changed = false;

      for (const bp of ['lg', 'md', 'sm', 'xs'] as BreakpointKey[]) {
        const nextRaw = allLayouts[bp];
        if (!nextRaw) continue;
        const nextItems = toGridItems(nextRaw);
        if (!layoutArraysEqual(nextItems, layouts[bp])) {
          patch[bp] = nextItems;
          changed = true;
        }
      }

      if (changed) {
        updateLayouts(patch);
      }
    },
    [isActive, layouts, updateLayouts],
  );

  return (
    <div ref={panelRef} className={isActive ? 'w-full' : 'hidden'}>
      {totalItems === 0 ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm font-medium text-slate-200">{emptyTitle}</p>
          <p className="text-xs text-slate-300/80">{emptyDesc}</p>
        </div>
      ) : canvasWidth > 0 ? (
        <Responsive
          width={canvasWidth}
          className={cn(
            'layout min-h-[calc(100dvh-112px)]',
            !settled && 'rgl-instant',
          )}
          layouts={effectiveLayouts}
          breakpoints={gridBreakpoints}
          cols={cols}
          rowHeight={isMobile ? Math.max(76, Math.min(theme.rowHeight, 88)) : theme.rowHeight}
          margin={isMobile ? [10, 12] : [theme.gap, theme.gap]}
          containerPadding={[0, 0]}
          isDraggable={editMode}
          isResizable={editMode}
          draggableHandle=".cyber-drag-handle"
          compactType={null}
          preventCollision={Boolean(draggingMergeSourceId)}
          useCSSTransforms
          onDragStart={(_layout, oldItem) => {
            const w = widgets[oldItem.i];
            if (w && (w.type === 'shortcut' || w.type === 'icon-folder')) {
              setDraggingMergeSourceId(oldItem.i);
            }
          }}
          onDrag={(_layout, _oldItem, newItem, _placeholder, _e, element) => {
            if (!draggingMergeSourceId) return;
            const hit = findMergeTargetAtElement(element, newItem.i);
            setMergeTargetId((prev) => (prev === hit ? prev : hit));
          }}
          onDragStop={(_layout, _oldItem, newItem, _placeholder, _e, element) => {
            const hit = draggingMergeSourceId
              ? (findMergeTargetAtElement(element, newItem.i) ?? mergeTargetId)
              : null;
            setDraggingMergeSourceId(null);
            setMergeTargetId(null);
            if (hit && hit !== newItem.i) {
              skipNextLayoutCommitRef.current = true;
              const outcome = mergeWidgetsIntoFolder(
                newItem.i,
                hit,
                defaultFolderName,
              );
              if (outcome === 'created') {
                toast.success(mergedIntoFolderMsg);
              } else if (outcome === 'added') {
                toast.success(addedToFolderMsg);
              }
            }
          }}
          onLayoutChange={handleLayoutChange}
        >
          {rootWidgets.map((widget) => {
            const isResizable = widgetRegistry.get(widget.type)?.resizable !== false;
            return (
              <div
                key={widget.id}
                className={cn('h-full w-full', !isResizable && 'widget-no-resize')}
              >
                <WidgetWrapper
                  widget={widget}
                  mergeTargetActive={mergeTargetId === widget.id}
                  desktopGroups={groups}
                  desktopLayouts={layouts}
                />
              </div>
            );
          })}
          {groupList.map((group) => (
            <div key={group.id} className="h-full w-full">
              <GroupContainer
                group={group}
                desktopWidgets={widgets}
                desktopGroups={groups}
                desktopLayouts={layouts}
              />
            </div>
          ))}
        </Responsive>
      ) : (
        <div className="min-h-[calc(100dvh-112px)]" />
      )}
    </div>
  );
});

export const DESKTOP_WHEEL_SWITCH_THRESHOLD = 280;
export const DESKTOP_BOUNDARY_SETTLE_MS = 380;
const DESKTOP_WHEEL_IDLE_RESET_MS = 220;
const DESKTOP_WHEEL_COOLDOWN_MS = 650;
const DESKTOP_PULL_MAX_OFFSET_PX = 32;
const MOBILE_SWIPE_SWITCH_THRESHOLD = 84;
const MOBILE_SWIPE_MAX_OFFSET_PX = 40;

/**
 * Maps raw accumulated overscroll distance to a rubber-band damped pixel offset
 * and normalized [0, 1] progress toward the desktop switch threshold.
 */
export function computeDampedPull(
  accumulated: number,
  threshold = DESKTOP_WHEEL_SWITCH_THRESHOLD,
  maxOffset = DESKTOP_PULL_MAX_OFFSET_PX,
): { offset: number; progress: number } {
  if (accumulated === 0 || threshold <= 0) {
    return { offset: 0, progress: 0 };
  }
  const sign = Math.sign(accumulated);
  const progress = Math.min(1, Math.abs(accumulated) / threshold);
  // Exponential resistance curve: responsive at first, progressively stiffer near threshold.
  const damped = maxOffset * (1 - Math.exp(-progress * 2.2)) / (1 - Math.exp(-2.2));
  return {
    offset: sign * damped,
    progress,
  };
}

function toGridItems(items: Layout[]): GridItemLayout[] {
  return items.map((item) => ({
    i: item.i,
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
    minW: item.minW,
    minH: item.minH,
    maxW: item.maxW,
    maxH: item.maxH,
  }));
}

function layoutArraysEqual(a: GridItemLayout[], b: GridItemLayout[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (x.i !== y.i || x.x !== y.x || x.y !== y.y || x.w !== y.w || x.h !== y.h) {
      return false;
    }
  }
  return true;
}

/**
 * Checks whether an ancestor element between `target` and `document.body`
 * can still scroll vertically in the wheel direction.
 */
function canAncestorScroll(target: EventTarget | null, deltaY: number): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollable = overflowY === 'auto' || overflowY === 'scroll';
    if (isScrollable && el.scrollHeight > el.clientHeight + 2) {
      const canScrollDown = deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2;
      const canScrollUp = deltaY < 0 && el.scrollTop > 2;
      if (canScrollDown || canScrollUp) {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

export function GridCanvas() {
  const { t } = useI18n();
  const vp = useViewport();
  const isMobile = vp.isMobile;
  const hydrated = useAppStore((s) => s.hydrated);
  const editMode = useAppStore((s) => s.editMode);
  const cleanScreen = useAppStore((s) => s.cleanScreen);
  const sidebarExpanded = useAppStore((s) => s.sidebarExpanded);
  const activeDesktopId = useAppStore((s) => s.activeDesktopId);
  const desktops = useAppStore((s) => s.desktops);
  const desktopTransitionDir = useAppStore((s) => s.desktopTransitionDir);
  const stepDesktop = useAppStore((s) => s.stepDesktop);
  const theme = useAppStore((s) => s.theme);
  const updateLayouts = useAppStore((s) => s.updateLayouts);
  const mergeWidgetsIntoFolder = useAppStore((s) => s.mergeWidgetsIntoFolder);

  const sidebar = resolveSidebarConfig(theme.sidebar);
  const effectiveBarSize = clampSidebarSize(sidebar.widthPx, sidebar.position, vp.width, vp.height);
  const barOffset = !cleanScreen && sidebarExpanded ? effectiveBarSize + 16 : 20;
  const estPadLeft = !isMobile && !cleanScreen && sidebarExpanded && sidebar.position === 'left' ? barOffset : 20;
  const estPadRight = !isMobile && !cleanScreen && sidebarExpanded && sidebar.position === 'right' ? barOffset : 20;

  const canvasMeasureRef = useRef<HTMLDivElement | null>(null);
  const [canAnimateSwitch, setCanAnimateSwitch] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(() =>
    estimateInitialCanvasWidth({
      viewportWidth: vp.width,
      isMobile,
      horizontalPadding: isMobile ? 24 : estPadLeft + estPadRight,
      gridCols: theme.gridCols,
      gap: theme.gap,
    }),
  );
  const [visitedDesktopIds, setVisitedDesktopIds] = useState<string[]>(() =>
    activeDesktopId ? [activeDesktopId] : [],
  );
  const wheelAccRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const lastSwitchAtRef = useRef(0);
  const lastPageScrollAtRef = useRef(0);
  const touchSwipeRef = useRef<{ x: number; y: number; lockedAxis: 'x' | 'y' | null } | null>(null);
  const [pullState, setPullState] = useState<{
    dir: 0 | 1 | -1;
    progress: number;
    offsetY: number;
    offsetX: number;
    transition: 'pull' | 'snapback' | 'none';
  }>({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'none' });

  const cols = useMemo(
    () => ({
      lg: theme.gridCols,
      md: Math.min(10, theme.gridCols),
      sm: Math.min(6, theme.gridCols),
      xs: 4,
    }),
    [theme.gridCols],
  );
  const gridBreakpoints = useMemo(
    () => computeGridBreakpoints(theme.gridCols, theme.gap),
    [theme.gridCols, theme.gap],
  );

  // Ensure the active desktop is immediately registered, and enable switch animations only after initial paint.
  useEffect(() => {
    if (!hydrated) return;
    setCanAnimateSwitch(true);
    setVisitedDesktopIds((prev) => {
      const validIds = new Set(desktops.map((d) => d.id));
      const next = prev.filter((id) => validIds.has(id));
      if (activeDesktopId && validIds.has(activeDesktopId) && !next.includes(activeDesktopId)) {
        next.push(activeDesktopId);
      }
      if (next.length === prev.length && next.every((id, idx) => id === prev[idx])) {
        return prev;
      }
      return next;
    });
  }, [hydrated, activeDesktopId, desktops]);

  // Pre-decode cached logos immediately and progressively pre-mount remaining desktops during idle slices
  // so the very first switch to any combination is already mounted, laid out, and decoded with zero flicker.
  useEffect(() => {
    if (!hydrated || canvasWidth <= 0) return;
    warmDesktopLogos(desktops);

    const unvisited = desktops.find((d) => d.id !== activeDesktopId && !visitedDesktopIds.includes(d.id));
    if (!unvisited) return;

    type IdleWindow = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    const win = window as IdleWindow;
    let idleHandle: number | null = null;
    const delayTimer = window.setTimeout(() => {
      const mountNext = () => {
        setVisitedDesktopIds((prev) =>
          prev.includes(unvisited.id) ? prev : [...prev, unvisited.id],
        );
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(mountNext, { timeout: 300 });
      } else {
        mountNext();
      }
    }, 90);

    return () => {
      window.clearTimeout(delayTimer);
      if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
    };
  }, [hydrated, canvasWidth, desktops, activeDesktopId, visitedDesktopIds]);

  const renderedDesktops = useMemo<DesktopSpace[]>(() => {
    const visitedSet = new Set(visitedDesktopIds);
    if (activeDesktopId) visitedSet.add(activeDesktopId);
    return desktops.filter((d) => visitedSet.has(d.id));
  }, [desktops, visitedDesktopIds, activeDesktopId]);

  // Measure persistent canvas width and keep synced across resizes / sidebar changes.
  useLayoutEffect(() => {
    if (!hydrated) return;
    const node = canvasMeasureRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.round(node.clientWidth);
      if (next > 0) {
        setCanvasWidth((prev) => (prev === next ? prev : next));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [hydrated]);

  // Reset pull transform (without snapback transition) & scroll position before paint
  // when switching desktops so there is zero rebound or scroll jump.
  useLayoutEffect(() => {
    wheelAccRef.current = 0;
    if (wheelResetTimerRef.current !== null) {
      window.clearTimeout(wheelResetTimerRef.current);
      wheelResetTimerRef.current = null;
    }
    setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'none' });
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeDesktopId]);

  const findMergeTargetAtElement = useCallback(
    (draggedEl: HTMLElement | undefined, sourceId: string): string | null => {
      if (!draggedEl) return null;
      const rect = draggedEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const candidates = document.querySelectorAll<HTMLElement>('[data-merge-target-id]');
      for (const node of candidates) {
        const targetId = node.dataset.mergeTargetId;
        if (!targetId || targetId === sourceId) continue;
        const r = node.getBoundingClientRect();
        if (cx >= r.left - 8 && cx <= r.right + 8 && cy >= r.top - 8 && cy <= r.bottom + 8) {
          return targetId;
        }
      }
      return null;
    },
    [],
  );

  // Mouse wheel / trackpad gesture (with boundary settle & rubber-band damping) & Alt+Arrow shortcuts.
  const swipeSwitchDesktop = theme.swipeSwitchDesktop ?? true;

  useEffect(() => {
    const clearPull = (transition: 'snapback' | 'none' = 'snapback') => {
      wheelAccRef.current = 0;
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
      setPullState((prev) =>
        prev.dir === 0 &&
        prev.progress === 0 &&
        prev.offsetY === 0 &&
        prev.offsetX === 0 &&
        prev.transition === transition
          ? prev
          : { dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition },
      );
    };

    const handleScroll = () => {
      lastPageScrollAtRef.current = Date.now();
      if (wheelAccRef.current !== 0) {
        clearPull();
      }
    };

    const handleWheel = (event: WheelEvent) => {
      if (!swipeSwitchDesktop || editMode || cleanScreen || desktops.length <= 1) return;
      if (event.ctrlKey || event.metaKey) return;
      if (Math.abs(event.deltaY) < 1) return;
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      if ((event.target as HTMLElement | null)?.closest('[data-workspace-sidebar]')) return;
      if (canAncestorScroll(event.target, event.deltaY)) return;

      const now = Date.now();
      const scrollRoot = document.scrollingElement ?? document.documentElement;
      const maxScrollY = Math.max(0, scrollRoot.scrollHeight - window.innerHeight);
      const winScrollable = maxScrollY > 6;

      // Let the window itself scroll first if the current desktop has icons above or below.
      if (winScrollable) {
        const canScrollDown = event.deltaY > 0 && scrollRoot.scrollTop < maxScrollY - 4;
        const canScrollUp = event.deltaY < 0 && scrollRoot.scrollTop > 4;
        if (canScrollDown || canScrollUp) {
          lastPageScrollAtRef.current = now;
          clearPull();
          return;
        }
        // Absorb trailing scroll momentum after reaching top/bottom so users can view edge icons first.
        if (now - lastPageScrollAtRef.current < DESKTOP_BOUNDARY_SETTLE_MS) {
          clearPull();
          return;
        }
      }

      if (now - lastSwitchAtRef.current < DESKTOP_WHEEL_COOLDOWN_MS) {
        clearPull();
        return;
      }

      // Reset accumulator cleanly if user reverses scroll direction.
      if (
        (wheelAccRef.current > 0 && event.deltaY < 0) ||
        (wheelAccRef.current < 0 && event.deltaY > 0)
      ) {
        wheelAccRef.current = 0;
      }

      // Cap single wheel event contribution so one fast notch never bypasses damping instantly.
      const clampedDelta = Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 110);
      wheelAccRef.current += clampedDelta;

      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelResetTimerRef.current = null;
        wheelAccRef.current = 0;
        setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'snapback' });
      }, DESKTOP_WHEEL_IDLE_RESET_MS);

      const dir: 1 | -1 = wheelAccRef.current > 0 ? 1 : -1;
      const { offset, progress } = computeDampedPull(
        wheelAccRef.current,
        DESKTOP_WHEEL_SWITCH_THRESHOLD,
        DESKTOP_PULL_MAX_OFFSET_PX,
      );

      if (Math.abs(wheelAccRef.current) >= DESKTOP_WHEEL_SWITCH_THRESHOLD) {
        clearPull('none');
        lastSwitchAtRef.current = now;
        stepDesktop(dir);
        return;
      }

      setPullState({
        dir,
        progress,
        offsetY: -offset,
        offsetX: 0,
        transition: 'pull',
      });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (cleanScreen) return;
      if (!event.altKey) return;
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      const tag = (event.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        stepDesktop(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        stepDesktop(-1);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = null;
      }
      clearPull();
    };
  }, [swipeSwitchDesktop, editMode, cleanScreen, desktops.length, stepDesktop]);

  const mainPaddingStyle = isMobile
    ? {
        paddingLeft: 12,
        paddingRight: 12,
        paddingTop: 16,
        paddingBottom:
          !cleanScreen && sidebarExpanded
            ? 'calc(76px + env(safe-area-inset-bottom, 0px))'
            : 'calc(28px + env(safe-area-inset-bottom, 0px))',
      }
    : {
        paddingLeft: !cleanScreen && sidebarExpanded && sidebar.position === 'left' ? barOffset : 20,
        paddingRight:
          !cleanScreen && sidebarExpanded && sidebar.position === 'right' ? barOffset : 20,
        paddingTop: !cleanScreen && sidebarExpanded && sidebar.position === 'top' ? barOffset : 24,
        paddingBottom:
          !cleanScreen && sidebarExpanded && sidebar.position === 'bottom'
            ? effectiveBarSize + 36
            : 40,
      };

  const desktopHorizontalPadding = mainPaddingStyle.paddingLeft + mainPaddingStyle.paddingRight;
  const mainStyle = isMobile
    ? mainPaddingStyle
    : {
        ...mainPaddingStyle,
        maxWidth: computeDesktopCanvasMaxWidth(
          theme.gridCols,
          theme.gap,
          desktopHorizontalPadding,
        ),
      };

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (
      !swipeSwitchDesktop ||
      editMode ||
      cleanScreen ||
      desktops.length <= 1 ||
      event.touches.length !== 1
    ) {
      touchSwipeRef.current = null;
      return;
    }
    if (document.querySelector('[role="dialog"], [role="menu"]')) {
      touchSwipeRef.current = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [data-workspace-sidebar]')) {
      touchSwipeRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchSwipeRef.current = { x: touch.clientX, y: touch.clientY, lockedAxis: null };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchSwipeRef.current;
    if (!swipeSwitchDesktop || !start || editMode || cleanScreen || event.touches.length !== 1) {
      return;
    }
    const touch = event.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (!start.lockedAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      start.lockedAxis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
    }
    if (start.lockedAxis !== 'x') return;

    const { offset, progress } = computeDampedPull(
      dx,
      MOBILE_SWIPE_SWITCH_THRESHOLD,
      MOBILE_SWIPE_MAX_OFFSET_PX,
    );
    setPullState({
      dir: dx < 0 ? 1 : -1,
      progress,
      offsetY: 0,
      offsetX: offset,
      transition: 'pull',
    });
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchSwipeRef.current;
    touchSwipeRef.current = null;
    if (
      !swipeSwitchDesktop ||
      !start ||
      editMode ||
      cleanScreen ||
      event.changedTouches.length !== 1
    ) {
      setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'snapback' });
      return;
    }
    if (start.lockedAxis === 'y') {
      setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'none' });
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= MOBILE_SWIPE_SWITCH_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.6) {
      setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'none' });
      stepDesktop(dx < 0 ? 1 : -1);
    } else {
      setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'snapback' });
    }
  };

  const handleTouchCancel = () => {
    touchSwipeRef.current = null;
    setPullState({ dir: 0, progress: 0, offsetY: 0, offsetX: 0, transition: 'snapback' });
  };

  const targetPullDesktop = useMemo(() => {
    if (pullState.dir === 0 || desktops.length <= 1) return null;
    const curIdx = desktops.findIndex((d) => d.id === activeDesktopId);
    if (curIdx === -1) return null;
    const nextIdx = (((curIdx + pullState.dir) % desktops.length) + desktops.length) % desktops.length;
    return desktops[nextIdx] ?? null;
  }, [pullState.dir, desktops, activeDesktopId]);

  const desktopSwitchEffect: DesktopSwitchEffect = theme.desktopSwitchEffect ?? 'slide';
  const pullTransitionCss =
    pullState.transition === 'pull'
      ? 'transform 70ms cubic-bezier(0.22, 1, 0.36, 1)'
      : pullState.transition === 'snapback'
        ? 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'none';
  const showPullHint = !isMobile && pullState.progress > 0.14 && Boolean(targetPullDesktop);

  if (!hydrated) {
    return (
      <main
        style={mainStyle}
        className="relative z-10 mx-auto min-h-[100dvh] w-full overflow-clip"
      />
    );
  }

  return (
    <main
      aria-hidden={cleanScreen}
      data-clean-surface={cleanScreen ? 'true' : undefined}
      style={mainStyle}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      className={cn(
        'relative z-10 mx-auto min-h-[100dvh] w-full overflow-clip transition-[opacity,transform] duration-300',
        cleanScreen ? 'pointer-events-none scale-[0.985] opacity-0' : 'opacity-100',
        editMode && 'edit-mode-active',
      )}
    >
      <div
        ref={canvasMeasureRef}
        className="relative w-full"
        style={{
          transform:
            pullState.offsetY !== 0 || pullState.offsetX !== 0
              ? `translate3d(${pullState.offsetX}px, ${pullState.offsetY}px, 0)`
              : 'none',
          transition: pullTransitionCss,
        }}
      >
        {renderedDesktops.map((desk) => {
          const isActive = desk.id === activeDesktopId;
          return (
            <DesktopGridPanel
              key={desk.id}
              desktopId={desk.id}
              isActive={isActive}
              canAnimateSwitch={canAnimateSwitch}
              canvasWidth={canvasWidth}
              cols={cols}
              gridBreakpoints={gridBreakpoints}
              theme={theme}
              editMode={editMode}
              isMobile={isMobile}
              desktopTransitionDir={desktopTransitionDir}
              desktopSwitchEffect={desktopSwitchEffect}
              widgets={desk.widgets}
              groups={desk.groups}
              layouts={desk.layouts}
              emptyTitle={t.canvas.emptyTitle}
              emptyDesc={t.canvas.emptyDesc}
              defaultFolderName={t.canvas.defaultFolderName}
              mergedIntoFolderMsg={t.canvas.mergedIntoFolder}
              addedToFolderMsg={t.canvas.addedToFolder}
              updateLayouts={updateLayouts}
              mergeWidgetsIntoFolder={mergeWidgetsIntoFolder}
              findMergeTargetAtElement={findMergeTargetAtElement}
            />
          );
        })}
      </div>

      {showPullHint && targetPullDesktop ? (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-100 shadow-lg backdrop-blur-xl transition-opacity duration-150',
            pullState.dir === 1 ? 'bottom-5' : 'top-5',
          )}
          style={{ opacity: Math.min(1, pullState.progress * 1.35) }}
        >
          {pullState.dir === 1 ? (
            <ChevronDown className="h-3.5 w-3.5 text-sky-300" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-sky-300" />
          )}
          <span className="max-w-[120px] truncate font-medium">{targetPullDesktop.name}</span>
          <span className="h-1 w-12 overflow-hidden rounded-full bg-white/15">
            <span
              className="block h-full rounded-full bg-sky-300 transition-[width] duration-75"
              style={{ width: `${Math.round(pullState.progress * 100)}%` }}
            />
          </span>
        </div>
      ) : null}
    </main>
  );
}
