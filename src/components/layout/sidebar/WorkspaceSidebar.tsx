import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { isLayoutProbeEnabled, probeElementStability } from '@/lib/debug/layoutProbe';
import { cn, getGlassSurfaceStyle } from '@/lib/utils';
import { useViewport } from '@/lib/viewport';
import type { DesktopIconName, DesktopSpace, SidebarPosition } from '@/types/schema';
import { DesktopGroupEditorPopover } from './DesktopGroupEditorPopover';
import { DESKTOP_ICONS } from './desktopIcons';
import {
  clampSidebarSize,
  getPopoverSide,
  resolveSidebarConfig,
} from './sidebarMetrics';

interface SortableSidebarItemProps {
  desktop: DesktopSpace;
  label: string;
  active: boolean;
  isLightGlass: boolean;
  canDelete: boolean;
  position: SidebarPosition;
  effectiveSize: number;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function SortableSidebarItem({
  desktop,
  label,
  active,
  isLightGlass,
  canDelete,
  position,
  effectiveSize,
  onSelect,
  onEdit,
  onDelete,
}: SortableSidebarItemProps) {
  const { t } = useI18n();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: desktop.id,
  });

  const Icon = DESKTOP_ICONS[desktop.icon] ?? DESKTOP_ICONS.home;
  const isHorizontal = position === 'top' || position === 'bottom';
  const isWideVertical = !isHorizontal && effectiveSize >= 116;
  const isCompactIconOnly = effectiveSize < 64;

  const indicatorClass =
    position === 'left'
      ? 'inset-y-2.5 left-0 w-[3px] rounded-r-full'
      : position === 'right'
        ? 'inset-y-2.5 right-0 w-[3px] rounded-l-full'
        : position === 'top'
          ? 'inset-x-2.5 top-0 h-[3px] rounded-b-full'
          : 'inset-x-2.5 bottom-0 h-[3px] rounded-t-full';

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          ref={setNodeRef}
          style={{
            transform: isDragging ? undefined : CSS.Translate.toString(transform),
            transition: isDragging ? undefined : transition,
          }}
          className={cn(
            'relative shrink-0',
            isHorizontal ? 'h-full' : 'w-full',
            isDragging && 'z-40 opacity-30',
          )}
        >
          <button
            type="button"
            onClick={onSelect}
            {...attributes}
            {...listeners}
            title={label}
            className={cn(
              'relative flex items-center justify-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40',
              !isDragging && 'transition-colors duration-150',
              isHorizontal
                ? cn('h-full px-3.5', isCompactIconOnly ? 'flex-row gap-1.5' : 'flex-col gap-1')
                : isWideVertical
                  ? 'w-full flex-row justify-start gap-2.5 px-3.5 py-2.5 text-left'
                  : 'w-full flex-col gap-1 py-3',
              active
                ? isLightGlass
                  ? 'bg-slate-900/12 text-slate-900'
                  : 'bg-white/[0.16] text-white'
                : isLightGlass
                  ? 'text-slate-700 hover:bg-slate-900/8 hover:text-slate-950'
                  : 'text-slate-300/85 hover:bg-white/[0.08] hover:text-white',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute bg-sky-400 transition-opacity duration-150',
                indicatorClass,
                active ? 'opacity-100' : 'opacity-0',
              )}
            />
            <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={active ? 2 : 1.75} />
            {!isCompactIconOnly || isHorizontal ? (
              <span
                className={cn(
                  'truncate text-[11px] font-medium leading-none',
                  isWideVertical ? 'min-w-0 flex-1 text-xs' : 'max-w-[66px]',
                )}
              >
                {label}
              </span>
            ) : null}
          </button>
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent>
        <ContextMenuItem onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
          {t.sidebar.editGroup}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          disabled={!canDelete}
          className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t.sidebar.deleteGroup}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function WorkspaceSidebar() {
  const { locale, setLocale, t } = useI18n();
  const vp = useViewport();
  const isMobile = vp.isMobile;
  const hydrated = useAppStore((s) => s.hydrated);
  const desktops = useAppStore((s) => s.desktops);
  const activeDesktopId = useAppStore((s) => s.activeDesktopId);
  const cleanScreen = useAppStore((s) => s.cleanScreen);
  const editMode = useAppStore((s) => s.editMode);
  const sidebarExpanded = useAppStore((s) => s.sidebarExpanded);
  const theme = useAppStore((s) => s.theme);
  const switchDesktop = useAppStore((s) => s.switchDesktop);
  const stepDesktop = useAppStore((s) => s.stepDesktop);
  const addDesktop = useAppStore((s) => s.addDesktop);
  const updateDesktop = useAppStore((s) => s.updateDesktop);
  const deleteDesktop = useAppStore((s) => s.deleteDesktop);
  const reorderDesktops = useAppStore((s) => s.reorderDesktops);
  const toggleSidebarExpanded = useAppStore((s) => s.toggleSidebarExpanded);
  const updateSidebar = useAppStore((s) => s.updateSidebar);
  const openWidgetLibrary = useAppStore((s) => s.openWidgetLibrary);
  const addGroup = useAppStore((s) => s.addGroup);
  const toggleEditMode = useAppStore((s) => s.toggleEditMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const setCleanScreen = useAppStore((s) => s.setCleanScreen);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);
  const cycleDailyWallpaper = useAppStore((s) => s.cycleDailyWallpaper);

  const [addOpen, setAddOpen] = useState(false);
  const [editingDesktop, setEditingDesktop] = useState<DesktopSpace | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [draggingDesktopId, setDraggingDesktopId] = useState<string | null>(null);
  const lastWheelAtRef = useRef(0);
  const asideRef = useRef<HTMLElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLayoutProbeEnabled() || !asideRef.current) return;
    return probeElementStability(asideRef.current, `sidebar:${activeDesktopId}`, 900);
  }, [activeDesktopId]);

  const desktopIds = useMemo(() => desktops.map((d) => d.id), [desktops]);
  const draggingDesktop = useMemo(
    () => (draggingDesktopId ? desktops.find((d) => d.id === draggingDesktopId) ?? null : null),
    [desktops, draggingDesktopId],
  );

  const sidebar = resolveSidebarConfig(theme.sidebar);
  const position: SidebarPosition = isMobile ? 'bottom' : sidebar.position;
  const isHorizontal = position === 'top' || position === 'bottom';
  const effectiveSize = isMobile
    ? 58
    : clampSidebarSize(sidebar.widthPx, position, vp.width, vp.height);
  const popoverSide = getPopoverSide(position);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
  );

  const glass = getGlassSurfaceStyle(
    theme.glassMode,
    Math.max(30, theme.cardOpacity - 2),
    theme.glassBlur,
    { showBorder: true },
  );

  const getDesktopLabel = (desk: DesktopSpace) => {
    if (desk.presetKey && desk.presetKey in t.sidebar.presets) {
      return t.sidebar.presets[desk.presetKey];
    }
    return desk.name;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingDesktopId(String(event.active.id));
  };

  const handleDragCancel = () => {
    setDraggingDesktopId(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingDesktopId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = desktops.findIndex((d) => d.id === active.id);
    const newIndex = desktops.findIndex((d) => d.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderDesktops(
      arrayMove(
        desktops.map((d) => d.id),
        oldIndex,
        newIndex,
      ),
    );
  };

  const handleWheel = (event: WheelEvent<HTMLElement>) => {
    event.stopPropagation();
    const scroller = scrollContainerRef.current;

    // If icons overflow the bar, scroll the icon list smoothly without showing a scrollbar.
    if (scroller) {
      if (isHorizontal && scroller.scrollWidth > scroller.clientWidth + 2) {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        const canLeft = delta < 0 && scroller.scrollLeft > 1;
        const canRight = delta > 0 && scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
        if (canLeft || canRight) {
          scroller.scrollLeft += delta;
          return;
        }
      } else if (!isHorizontal && scroller.scrollHeight > scroller.clientHeight + 2) {
        const canUp = event.deltaY < 0 && scroller.scrollTop > 1;
        const canDown =
          event.deltaY > 0 && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
        if (canUp || canDown) {
          return;
        }
      }
    }

    if (theme.swipeSwitchDesktop === false) return;

    const now = Date.now();
    if (now - lastWheelAtRef.current < 500) return;
    if (Math.abs(event.deltaY) < 24) return;
    lastWheelAtRef.current = now;
    stepDesktop(event.deltaY > 0 ? 1 : -1);
  };

  const handleResizeStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsResizing(true);

    const onMove = (moveEvent: PointerEvent) => {
      let rawSize = effectiveSize;
      if (position === 'left') rawSize = moveEvent.clientX;
      else if (position === 'right') rawSize = window.innerWidth - moveEvent.clientX;
      else if (position === 'top') rawSize = moveEvent.clientY;
      else rawSize = window.innerHeight - moveEvent.clientY;

      const clamped = clampSidebarSize(rawSize, position, window.innerWidth, window.innerHeight);
      updateSidebar({ widthPx: clamped });
    };

    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleCreate = (name: string, icon: DesktopIconName) => {
    addDesktop(name, icon);
    toast.success(t.sidebar.addedToast);
  };

  const handleEditSave = (name: string, icon: DesktopIconName) => {
    if (!editingDesktop) return;
    updateDesktop(editingDesktop.id, { name, icon });
    setEditingDesktop(null);
    toast.success(t.sidebar.updatedToast);
  };

  const handleDelete = (desktopId: string) => {
    if (desktops.length <= 1) {
      toast.error(t.sidebar.cannotDeleteLast);
      return;
    }
    deleteDesktop(desktopId);
    toast.success(t.sidebar.deletedToast);
  };

  if (!hydrated || cleanScreen) {
    return null;
  }

  // Collapsed sleek edge toggle tab
  if (!sidebarExpanded) {
    const collapsedPosClass =
      position === 'left'
        ? 'left-0 top-1/2 -translate-y-1/2 rounded-r-xl border-l-0 px-1.5 py-4'
        : position === 'right'
          ? 'right-0 top-1/2 -translate-y-1/2 rounded-l-xl border-r-0 px-1.5 py-4'
          : position === 'top'
            ? 'top-0 left-1/2 -translate-x-1/2 rounded-b-xl border-t-0 px-4 py-1.5'
            : 'bottom-0 left-1/2 -translate-x-1/2 rounded-t-xl border-b-0 px-4 py-1.5';

    const ExpandIcon =
      position === 'left'
        ? ChevronRight
        : position === 'right'
          ? ChevronLeft
          : position === 'top'
            ? ChevronDown
            : ChevronUp;

    return (
      <button
        type="button"
        data-workspace-sidebar="true"
        onClick={toggleSidebarExpanded}
        onContextMenu={(e) => e.stopPropagation()}
        aria-label={t.sidebar.expand}
        title={t.sidebar.expand}
        style={{
          backgroundColor: glass.backgroundColor,
          backdropFilter: glass.backdropFilter,
          WebkitBackdropFilter: glass.WebkitBackdropFilter,
          borderColor: glass.borderColor,
        }}
        className={cn(
          'fixed z-30 flex items-center justify-center border shadow-lg transition-opacity hover:opacity-100',
          glass.isLight ? 'text-slate-900' : 'text-slate-100',
          collapsedPosClass,
        )}
      >
        <ExpandIcon className="h-4 w-4" />
      </button>
    );
  }

  const CollapseIcon =
    position === 'left'
      ? ChevronLeft
      : position === 'right'
        ? ChevronRight
        : position === 'top'
          ? ChevronUp
          : ChevronDown;

  const asidePosClass =
    position === 'left'
      ? 'inset-y-0 left-0 flex-col border-r'
      : position === 'right'
        ? 'inset-y-0 right-0 flex-col border-l'
        : position === 'top'
          ? 'inset-x-0 top-0 flex-row border-b'
          : 'inset-x-0 bottom-0 flex-row border-t';

  const resizeHandlePosClass =
    position === 'left'
      ? 'inset-y-0 -right-1 w-2 cursor-col-resize'
      : position === 'right'
        ? 'inset-y-0 -left-1 w-2 cursor-col-resize'
        : position === 'top'
          ? 'inset-x-0 -bottom-1 h-2 cursor-row-resize'
          : 'inset-x-0 -top-1 h-2 cursor-row-resize';

  const editAnchorPosStyle =
    position === 'left'
      ? { left: effectiveSize, top: '50%', transform: 'translateY(-50%)' }
      : position === 'right'
        ? { right: effectiveSize, top: '50%', transform: 'translateY(-50%)' }
        : position === 'top'
          ? { top: effectiveSize, left: '50%', transform: 'translateX(-50%)' }
          : { bottom: effectiveSize, left: '50%', transform: 'translateX(-50%)' };

  return (
    <aside
      ref={asideRef}
      data-workspace-sidebar="true"
      aria-label={t.sidebar.navLabel}
      onWheel={handleWheel}
      onContextMenu={(e) => e.stopPropagation()}
      style={{
        borderColor: glass.borderColor,
        isolation: 'isolate',
        width: isHorizontal ? undefined : effectiveSize,
        height: isHorizontal
          ? isMobile
            ? `calc(${effectiveSize}px + env(safe-area-inset-bottom, 0px))`
            : effectiveSize
          : undefined,
        paddingBottom: isMobile ? 'env(safe-area-inset-bottom, 0px)' : undefined,
      }}
      className={cn(
        'fixed z-30 flex items-center select-none',
        isResizing ? 'transition-none' : 'transition-[width,height] duration-150',
        asidePosClass,
      )}
    >
      {/* Dedicated static glass backdrop layer isolated from foreground icons so Chromium/Metal
          never drops or flickers sidebar icons when sibling canvas transitions or active item changes. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundColor: glass.backgroundColor,
          backdropFilter: glass.backdropFilter,
          WebkitBackdropFilter: glass.WebkitBackdropFilter,
          transform: 'translate3d(0, 0, 0)',
          backfaceVisibility: 'hidden',
          contain: 'strict',
        }}
      />
      {/* Scrollable workspace items (zero visible scrollbar) */}
      <div
        ref={scrollContainerRef}
        className={cn(
          'flex min-h-0 min-w-0 flex-1',
          isHorizontal
            ? 'h-full flex-row items-center overflow-x-auto overflow-y-hidden'
            : 'w-full flex-col items-center overflow-y-auto overflow-x-hidden py-3',
        )}
      >
        <div
          className={cn(
            'flex items-center',
            isHorizontal ? 'mx-auto h-full flex-row px-2' : 'my-auto w-full flex-col',
          )}
        >
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragCancel={handleDragCancel}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={desktopIds}
              strategy={isHorizontal ? horizontalListSortingStrategy : verticalListSortingStrategy}
            >
              {desktops.map((desk) => (
                <SortableSidebarItem
                  key={desk.id}
                  desktop={desk}
                  label={getDesktopLabel(desk)}
                  active={desk.id === activeDesktopId}
                  isLightGlass={glass.isLight}
                  canDelete={desktops.length > 1}
                  position={position}
                  effectiveSize={effectiveSize}
                  onSelect={() => switchDesktop(desk.id)}
                  onEdit={() => setEditingDesktop(desk)}
                  onDelete={() => handleDelete(desk.id)}
                />
              ))}
            </SortableContext>
            <DragOverlay dropAnimation={null}>
              {draggingDesktop ? (() => {
                const DragIcon = DESKTOP_ICONS[draggingDesktop.icon] ?? DESKTOP_ICONS.home;
                const dragLabel = getDesktopLabel(draggingDesktop);
                const isWideVertical = !isHorizontal && effectiveSize >= 116;
                const isCompactIconOnly = effectiveSize < 64;
                return (
                  <div
                    style={{
                      backgroundColor: glass.backgroundColor,
                      backdropFilter: glass.backdropFilter,
                      WebkitBackdropFilter: glass.WebkitBackdropFilter,
                      borderColor: glass.borderColor,
                    }}
                    className={cn(
                      'pointer-events-none flex items-center justify-center rounded-xl border text-center shadow-2xl',
                      glass.isLight ? 'text-slate-900' : 'text-white',
                      isHorizontal
                        ? cn(
                            'h-full px-3.5',
                            isCompactIconOnly ? 'flex-row gap-1.5' : 'flex-col gap-1',
                          )
                        : isWideVertical
                          ? 'w-full flex-row justify-start gap-2.5 px-3.5 py-2.5 text-left'
                          : 'w-full flex-col gap-1 py-3',
                    )}
                  >
                    <DragIcon className="h-[19px] w-[19px] shrink-0" strokeWidth={2} />
                    {!isCompactIconOnly || isHorizontal ? (
                      <span
                        className={cn(
                          'truncate text-[11px] font-medium leading-none',
                          isWideVertical ? 'min-w-0 flex-1 text-xs' : 'max-w-[66px]',
                        )}
                      >
                        {dragLabel}
                      </span>
                    ) : null}
                  </div>
                );
              })() : null}
            </DragOverlay>
          </DndContext>

          <DesktopGroupEditorPopover
            open={addOpen}
            onOpenChange={setAddOpen}
            mode="create"
            side={popoverSide}
            initialIcon="heart"
            onSave={handleCreate}
          >
            <button
              type="button"
              title={t.sidebar.addGroup}
              aria-label={t.sidebar.addGroup}
              className={cn(
                'flex shrink-0 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40',
                isHorizontal ? 'h-full w-11' : 'mt-1 h-11 w-full',
                glass.isLight
                  ? 'text-slate-700 hover:bg-slate-900/8 hover:text-slate-950'
                  : 'text-slate-300/85 hover:bg-white/[0.08] hover:text-white',
              )}
            >
              <Plus className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </DesktopGroupEditorPopover>
        </div>
      </div>

      {/* Mobile 1-tap action menu replacing desktop canvas right-click */}
      {isMobile ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={t.sidebar.mobileMenu}
              aria-label={t.sidebar.mobileMenu}
              className={cn(
                'flex h-full w-11 shrink-0 items-center justify-center border-l transition-colors focus-visible:outline-none',
                glass.isLight
                  ? 'border-slate-900/10 text-slate-700 hover:bg-slate-900/8'
                  : 'border-white/10 text-slate-200 hover:bg-white/[0.08]',
              )}
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="mb-2 w-48">
            <DropdownMenuItem onClick={() => openWidgetLibrary(null)}>
              <Plus className="h-3.5 w-3.5 text-sky-300" />
              <span>{t.contextMenu.addWidget}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                addGroup(t.contextMenu.newGroupDefault);
                setEditMode(true);
                toast.success(t.contextMenu.newGroupCreated);
              }}
            >
              <FolderPlus className="h-3.5 w-3.5 text-slate-300" />
              <span>{t.contextMenu.newGroup}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={toggleEditMode}>
              {editMode ? (
                <Check className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
              )}
              <span>{editMode ? t.contextMenu.finishEdit : t.contextMenu.editCanvas}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                cycleDailyWallpaper(1);
                toast.success(t.contextMenu.switchedDailyWallpaper);
              }}
            >
              <ImageIcon className="h-3.5 w-3.5 text-slate-300" />
              <span>{t.contextMenu.nextDailyWallpaper}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setCleanScreen(true);
                toast(t.contextMenu.cleanScreenHint);
              }}
            >
              <EyeOff className="h-3.5 w-3.5 text-slate-300" />
              <span>{t.contextMenu.cleanScreen}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
              className="justify-between"
            >
              <span className="flex items-center gap-2">
                <Languages className="h-3.5 w-3.5 text-slate-300" />
                <span>{t.contextMenu.switchLanguage}</span>
              </span>
              <span className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px]">
                {locale === 'zh' ? 'EN' : '中'}
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCanvasSettingsOpen(true)}>
              <Settings className="h-3.5 w-3.5 text-slate-300" />
              <span>{t.contextMenu.settings}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {/* Collapse button docked at end of bar */}
      {!isMobile ? (
        <button
          type="button"
          data-workspace-sidebar="true"
          onClick={toggleSidebarExpanded}
          title={t.sidebar.collapse}
          aria-label={t.sidebar.collapse}
          className={cn(
            'flex shrink-0 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40',
            isHorizontal ? 'h-full w-10 border-l' : 'h-10 w-full border-t',
            glass.isLight
              ? 'border-slate-900/10 text-slate-600 hover:bg-slate-900/8 hover:text-slate-950'
              : 'border-white/10 text-slate-400 hover:bg-white/[0.08] hover:text-white',
          )}
        >
          <CollapseIcon className="h-4 w-4" />
        </button>
      ) : null}

      {/* Edit-mode inner edge resize handle (desktop/tablet only, min 56px, max 1/8 of screen) */}
      {editMode && !isMobile ? (
        <div
          role="separator"
          aria-label={t.sidebar.resizeHint}
          title={t.sidebar.resizeHint}
          onPointerDown={handleResizeStart}
          onMouseDown={(e) => e.stopPropagation()}
          className={cn(
            'group/resize absolute z-40 flex items-center justify-center touch-none',
            resizeHandlePosClass,
          )}
        >
          <span
            className={cn(
              'rounded-full bg-sky-400/75 transition-all group-hover/resize:bg-sky-300',
              isHorizontal ? 'h-1 w-10 group-hover/resize:w-14' : 'h-10 w-1 group-hover/resize:h-14',
              isResizing && 'bg-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.8)]',
            )}
          />
          {isResizing ? (
            <span className="pointer-events-none absolute whitespace-nowrap rounded-md border border-white/20 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-sky-200 shadow-lg backdrop-blur-md">
              {effectiveSize}px
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Anchor edit popover beside the bar */}
      {editingDesktop ? (
        <div className="fixed z-50" style={editAnchorPosStyle}>
          <DesktopGroupEditorPopover
            open={Boolean(editingDesktop)}
            onOpenChange={(next) => {
              if (!next) setEditingDesktop(null);
            }}
            mode="edit"
            side={popoverSide}
            initialName={getDesktopLabel(editingDesktop)}
            initialIcon={editingDesktop.icon}
            onSave={handleEditSave}
          >
            <span className="block h-1 w-1" aria-hidden="true" />
          </DesktopGroupEditorPopover>
        </div>
      ) : null}
    </aside>
  );
}
