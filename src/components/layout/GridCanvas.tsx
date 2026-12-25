import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type Layout, type Layouts, Responsive, WidthProvider } from 'react-grid-layout';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import type { BreakpointKey, GridItemLayout } from '@/types/schema';
import { GroupContainer } from './GroupContainer';
import {
  clampSidebarSize,
  resolveSidebarConfig,
  useViewportSize,
} from './sidebar/sidebarMetrics';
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
  const vp = useViewportSize();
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

  const mountedDesktopRef = useRef<string | null>(null);
  const wheelAccRef = useRef(0);
  const lastSwitchAtRef = useRef(0);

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
    }),
    [theme.gridCols],
  );

  // Reset layout-mount guard when switching desktops so RGL initial mount never overwrites saved coords.
  useEffect(() => {
    mountedDesktopRef.current = null;
  }, [activeDesktopId]);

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

      const patch: Partial<Record<BreakpointKey, GridItemLayout[]>> = {};
      let changed = false;

      for (const bp of ['lg', 'md', 'sm'] as BreakpointKey[]) {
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

  const mainPaddingStyle = {
    paddingLeft: !cleanScreen && sidebarExpanded && sidebar.position === 'left' ? barOffset : 20,
    paddingRight: !cleanScreen && sidebarExpanded && sidebar.position === 'right' ? barOffset : 20,
    paddingTop: !cleanScreen && sidebarExpanded && sidebar.position === 'top' ? barOffset : 24,
    paddingBottom:
      !cleanScreen && sidebarExpanded && sidebar.position === 'bottom' ? effectiveBarSize + 36 : 40,
  };

  return (
    <main
      aria-hidden={cleanScreen}
      data-clean-surface={cleanScreen ? 'true' : undefined}
      style={mainPaddingStyle}
      className={cn(
        'relative z-10 mx-auto min-h-screen w-full max-w-[1680px] transition-all duration-300',
        cleanScreen ? 'pointer-events-none scale-[0.985] opacity-0' : 'scale-100 opacity-100',
        editMode && 'edit-mode-active',
      )}
    >
      {editMode ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-900/50 px-4 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-xl">
          <span className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-sky-300" />
            <span className="truncate">{t.canvas.editBanner}</span>
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-[11px] text-slate-300 sm:inline">
              {theme.gridCols} {t.canvas.editSummaryCols} · {totalItems} {t.canvas.editSummaryItems}
            </span>
            <button
              type="button"
              onClick={() => setEditMode(false)}
              className="flex h-7 items-center gap-1 rounded-lg border border-sky-300/45 bg-sky-400/20 px-2.5 text-[11px] font-medium text-sky-50 transition-colors hover:bg-sky-400/30"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{t.canvas.finishEdit}</span>
            </button>
          </div>
        </div>
      ) : null}

      <motion.div
        key={activeDesktopId}
        initial={{ opacity: 0, y: desktopTransitionDir * 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        {totalItems === 0 ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium text-slate-200">{t.canvas.emptyTitle}</p>
            <p className="text-xs text-slate-300/80">{t.canvas.emptyDesc}</p>
          </div>
        ) : (
          <ResponsiveGridLayout
            className="layout min-h-[calc(100vh-112px)]"
            layouts={layouts}
            breakpoints={{ lg: 1200, md: 900, sm: 0 }}
            cols={cols}
            rowHeight={theme.rowHeight}
            margin={[theme.gap, theme.gap]}
            containerPadding={[0, 0]}
            isDraggable={editMode}
            isResizable={editMode}
            draggableHandle=".cyber-drag-handle"
            compactType={null}
            preventCollision={false}
            useCSSTransforms
            onLayoutChange={handleLayoutChange}
          >
            {rootWidgets.map((widget) => (
              <div key={widget.id} className="h-full w-full">
                <WidgetWrapper widget={widget} />
              </div>
            ))}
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
