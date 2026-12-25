import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Layout, type Layouts, Responsive, WidthProvider } from 'react-grid-layout';
import { toast } from 'sonner';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import type { BreakpointKey, GridItemLayout } from '@/types/schema';
import { GroupContainer } from './GroupContainer';
import { clampSidebarSize, resolveSidebarConfig } from './sidebar/sidebarMetrics';
import { widgetRegistry } from '@/core/registry';
import { useViewport } from '@/lib/viewport';
import { WidgetWrapper } from './WidgetWrapper';

const ResponsiveGridLayout = WidthProvider(Responsive);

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
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const cleanScreen = useAppStore((s) => s.cleanScreen);
  const sidebarExpanded = useAppStore((s) => s.sidebarExpanded);
  const activeDesktopId = useAppStore((s) => s.activeDesktopId);
  const desktopTransitionDir = useAppStore((s) => s.desktopTransitionDir);
  const stepDesktop = useAppStore((s) => s.stepDesktop);
  const theme = useAppStore((s) => s.theme);
  const widgets = useAppStore((s) => s.widgets);
  const groups = useAppStore((s) => s.groups);
  const layouts = useAppStore((s) => s.layouts);
  const updateLayouts = useAppStore((s) => s.updateLayouts);
  const mergeWidgetsIntoFolder = useAppStore((s) => s.mergeWidgetsIntoFolder);

  const mountedDesktopRef = useRef<string | null>(null);
  const wheelAccRef = useRef(0);
  const lastSwitchAtRef = useRef(0);
  const touchSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const skipNextLayoutCommitRef = useRef(false);
  const [draggingMergeSourceId, setDraggingMergeSourceId] = useState<string | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string | null>(null);

  const rootWidgets = useMemo(
    () => Object.values(widgets).filter((w) => !w.parentGroupId),
    [widgets],
  );
  const groupList = useMemo(() => Object.values(groups), [groups]);

  const cols = useMemo(
    () => ({
      lg: theme.gridCols,
      md: Math.min(10, theme.gridCols),
      sm: Math.min(6, theme.gridCols),
      xs: 4,
    }),
    [theme.gridCols],
  );

  // Respect widget-level `resizable: false` inside react-grid-layout without mutating persisted state.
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

  // Reset layout-mount guard when switching desktops so RGL initial mount never overwrites saved coords.
  useEffect(() => {
    mountedDesktopRef.current = null;
  }, [activeDesktopId]);

  useEffect(() => {
    if (!editMode) {
      setDraggingMergeSourceId(null);
      setMergeTargetId(null);
    }
  }, [editMode]);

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

  // Mouse wheel / trackpad gesture & Alt+Arrow shortcuts for switching desktops.
  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      if (editMode || cleanScreen) return;
      if (event.ctrlKey || event.metaKey) return;
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      if (canAncestorScroll(event.target, event.deltaY)) return;

      // Let the window itself scroll first if the current desktop is taller than the viewport.
      const winScrollable = document.documentElement.scrollHeight > window.innerHeight + 6;
      if (winScrollable) {
        const atBottom =
          event.deltaY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        const atTop = event.deltaY < 0 && window.scrollY <= 4;
        if (!atBottom && !atTop) return;
      }

      const now = Date.now();
      if (now - lastSwitchAtRef.current < 420) {
        wheelAccRef.current = 0;
        return;
      }

      wheelAccRef.current += event.deltaY;
      if (Math.abs(wheelAccRef.current) >= 48) {
        const dir: 1 | -1 = wheelAccRef.current > 0 ? 1 : -1;
        wheelAccRef.current = 0;
        lastSwitchAtRef.current = now;
        stepDesktop(dir);
      }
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

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editMode, cleanScreen, stepDesktop]);

  const handleLayoutChange = useCallback(
    (_current: Layout[], allLayouts: Layouts) => {
      if (mountedDesktopRef.current !== activeDesktopId) {
        mountedDesktopRef.current = activeDesktopId;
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
    [activeDesktopId, layouts, updateLayouts],
  );

  const totalItems = rootWidgets.length + groupList.length;
  const sidebar = resolveSidebarConfig(theme.sidebar);
  const effectiveBarSize = clampSidebarSize(sidebar.widthPx, sidebar.position, vp.width, vp.height);
  const barOffset = !cleanScreen && sidebarExpanded ? effectiveBarSize + 16 : 20;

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

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (editMode || cleanScreen || event.touches.length !== 1) {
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
    touchSwipeRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchSwipeRef.current;
    touchSwipeRef.current = null;
    if (!start || editMode || cleanScreen || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      stepDesktop(dx < 0 ? 1 : -1);
    }
  };

  return (
    <main
      aria-hidden={cleanScreen}
      data-clean-surface={cleanScreen ? 'true' : undefined}
      style={mainPaddingStyle}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={cn(
        'relative z-10 mx-auto min-h-[100dvh] w-full transition-all duration-300',
        !isMobile && theme.gridCols <= 12 ? 'max-w-[1360px]' : 'max-w-[1680px]',
        cleanScreen ? 'pointer-events-none scale-[0.985] opacity-0' : 'scale-100 opacity-100',
        editMode && 'edit-mode-active',
      )}
    >
      {editMode ? (
        <div
          data-edit-banner="true"
          title={t.canvas.editBanner}
          className="mx-auto mb-3 flex w-fit items-center gap-2.5 rounded-full border border-white/20 bg-slate-900/60 py-1.5 pl-3.5 pr-1.5 text-xs text-slate-100 shadow-lg backdrop-blur-xl"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-sky-300" />
          <span className="font-medium">{t.canvas.editModeBadge}</span>
          <span className="font-mono text-[11px] text-slate-300">
            {totalItems}
          </span>
          <button
            type="button"
            onClick={() => setEditMode(false)}
            title={t.canvas.finishEdit}
            aria-label={t.canvas.finishEdit}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-sky-300/45 bg-sky-400/25 text-sky-50 transition-colors hover:bg-sky-400/40"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <motion.div
        key={activeDesktopId}
        initial={
          isMobile
            ? { opacity: 0, x: desktopTransitionDir * 28 }
            : { opacity: 0, y: desktopTransitionDir * 24 }
        }
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {totalItems === 0 ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium text-slate-200">{t.canvas.emptyTitle}</p>
            <p className="text-xs text-slate-300/80">{t.canvas.emptyDesc}</p>
          </div>
        ) : (
          <ResponsiveGridLayout
            className="layout min-h-[calc(100dvh-112px)]"
            layouts={effectiveLayouts}
            breakpoints={{ lg: 1200, md: 900, sm: 640, xs: 0 }}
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
                  t.canvas.defaultFolderName,
                );
                if (outcome === 'created') {
                  toast.success(t.canvas.mergedIntoFolder);
                } else if (outcome === 'added') {
                  toast.success(t.canvas.addedToFolder);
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
                  />
                </div>
              );
            })}
            {groupList.map((group) => (
              <div key={group.id} className="h-full w-full">
                <GroupContainer group={group} />
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </motion.div>
    </main>
  );
}
