import {
  ArrowDown,
  ArrowUp,
  FolderInput,
  FolderOutput,
  GripHorizontal,
  PackageX,
  Trash2,
  X,
} from 'lucide-react';
import { memo, type MouseEvent, type PointerEvent, useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n } from '@/core/i18n';
import { resolveWidgetMeta, widgetRegistry } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, BLUR_MODE_TO_PX, cn, getGlassSurfaceStyle } from '@/lib/utils';
import { useViewport } from '@/lib/viewport';
import type { BreakpointsLayout, WidgetGroup, WidgetInstance } from '@/types/schema';
import { WidgetErrorBoundary } from './WidgetErrorBoundary';

interface WidgetWrapperProps {
  widget: WidgetInstance;
  embedded?: boolean;
  groupIndex?: number;
  groupTotal?: number;
  mergeTargetActive?: boolean;
  desktopGroups?: Record<string, WidgetGroup>;
  desktopLayouts?: BreakpointsLayout;
}

export const WidgetWrapper = memo(function WidgetWrapper({
  widget,
  embedded = false,
  groupIndex = 0,
  groupTotal = 1,
  mergeTargetActive = false,
  desktopGroups,
  desktopLayouts,
}: WidgetWrapperProps) {
  const { locale, t } = useI18n();
  const { mode: viewport, isMobile, isTouch } = useViewport();
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const theme = useAppStore((s) => s.theme);
  const storeGroups = useAppStore((s) => (desktopGroups ? null : s.groups));
  const storeLayouts = useAppStore((s) => (desktopLayouts ? null : s.layouts));
  const groups = desktopGroups ?? storeGroups ?? {};
  const layouts = desktopLayouts ?? storeLayouts;
  const openWidgetSettings = useAppStore((s) => s.openWidgetSettings);
  const removeWidget = useAppStore((s) => s.removeWidget);
  const patchWidgetConfig = useAppStore((s) => s.patchWidgetConfig);
  const resizeWidget = useAppStore((s) => s.resizeWidget);
  const moveWidgetToGroup = useAppStore((s) => s.moveWidgetToGroup);
  const extractWidgetFromGroup = useAppStore((s) => s.extractWidgetFromGroup);
  const reorderGroupWidget = useAppStore((s) => s.reorderGroupWidget);

  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const definition = widgetRegistry.get(widget.type);
  const isFrameless = definition?.surface === 'frameless';
  const isMergeable =
    !embedded && (widget.type === 'shortcut' || widget.type === 'icon-folder');
  const useMinimalChrome =
    definition?.editChrome === 'minimal' || (!definition?.editChrome && isFrameless);

  const appearance = widget.appearance;
  const effectiveOpacity =
    appearance?.opacity !== null && appearance?.opacity !== undefined
      ? appearance.opacity
      : theme.cardOpacity;
  const effectiveBlurPx =
    appearance?.blurPx !== null && appearance?.blurPx !== undefined
      ? appearance.blurPx
      : appearance?.blurMode && appearance.blurMode !== 'md'
        ? BLUR_MODE_TO_PX[appearance.blurMode]
        : theme.glassBlur;
  const effectiveAccentColor =
    appearance?.accentColor && appearance.accentColor !== 'inherit'
      ? appearance.accentColor
      : theme.accentColor;
  const showBorder = appearance?.showBorder ?? true;

  const accent = ACCENT_PALETTES[effectiveAccentColor];
  const resolvedConfig = useMemo(
    () => widgetRegistry.resolveConfig(widget.type, widget.config),
    [widget.type, widget.config],
  );
  const currentGridSize = useMemo(() => {
    const activeLayout = layouts ? (isMobile ? layouts.xs : layouts.lg) : [];
    const entry = activeLayout.find((item) => item.i === widget.id);
    if (entry) {
      return { w: entry.w, h: entry.h };
    }
    return isMobile
      ? definition?.mobileSize ?? { w: Math.min(definition?.defaultSize.w ?? 1, 4), h: definition?.defaultSize.h ?? 1 }
      : definition?.defaultSize ?? { w: 1, h: 1 };
  }, [isMobile, layouts, widget.id, definition]);

  const groupList = useMemo(() => Object.values(groups), [groups]);
  const availableTargetGroups = useMemo(
    () => groupList.filter((g) => g.id !== widget.parentGroupId),
    [groupList, widget.parentGroupId],
  );

  const localizedMeta = definition ? resolveWidgetMeta(definition, locale, t) : undefined;
  const displayName = widget.title || localizedMeta?.name || definition?.name || widget.type;
  const Icon = definition?.icon;

  const handleRemove = () => {
    removeWidget(widget.id);
    toast.success(`${t.widgetWrapper.removedToast}: ${displayName}`);
  };

  const handleLongPressPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (editMode || event.button !== 0) {
      clearLongPress();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [data-no-long-press]')) {
      clearLongPress();
      return;
    }
    clearLongPress();
    longPressOriginRef.current = { x: event.clientX, y: event.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressOriginRef.current = null;
      suppressNextClickRef.current = true;
      setEditMode(true);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(12);
      }
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 450);
    }, 520);
  };

  const handleLongPressPointerMove = (event: PointerEvent<HTMLElement>) => {
    const origin = longPressOriginRef.current;
    if (!origin) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8) {
      clearLongPress();
    }
  };

  const handleClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (suppressNextClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressNextClickRef.current = false;
    }
  };

  const handleEditPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!editMode) {
      pointerDownRef.current = null;
      handleLongPressPointerDown(event);
      return;
    }
    if (event.button !== 0) {
      pointerDownRef.current = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-widget-action]')) {
      pointerDownRef.current = null;
      return;
    }
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleEditClick = (event: MouseEvent<HTMLElement>) => {
    if (!editMode) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-widget-action]')) {
      pointerDownRef.current = null;
      return;
    }
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start) return;
    const dist = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (dist < 5) {
      event.preventDefault();
      event.stopPropagation();
      openWidgetSettings(widget.id);
    }
  };

  const renderCardActionButtons = () => (
    <div
      data-widget-action="true"
      className="flex shrink-0 items-center gap-0.5"
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {embedded && widget.parentGroupId ? (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="h-5 w-5"
            title={t.widgetWrapper.moveUp}
            aria-label={t.widgetWrapper.moveUp}
            disabled={groupIndex <= 0}
            onClick={() => reorderGroupWidget(widget.parentGroupId!, widget.id, 'prev')}
          >
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-5 w-5"
            title={t.widgetWrapper.moveDown}
            aria-label={t.widgetWrapper.moveDown}
            disabled={groupIndex >= groupTotal - 1}
            onClick={() => reorderGroupWidget(widget.parentGroupId!, widget.id, 'next')}
          >
            <ArrowDown className="h-3 w-3" />
          </Button>
        </>
      ) : null}

      {availableTargetGroups.length > 0 || widget.parentGroupId ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              title={t.widgetWrapper.moveGroup}
              aria-label={t.widgetWrapper.moveGroup}
            >
              {widget.parentGroupId ? (
                <FolderOutput className="h-3.5 w-3.5" />
              ) : (
                <FolderInput className="h-3.5 w-3.5" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t.widgetWrapper.moveTitle}</DropdownMenuLabel>
            {widget.parentGroupId ? (
              <DropdownMenuItem
                onClick={() => {
                  extractWidgetFromGroup(widget.id);
                  toast.success(t.widgetWrapper.movedToDesktopToast);
                }}
              >
                <FolderOutput className="h-3.5 w-3.5 text-sky-300" />
                {t.widgetWrapper.moveToDesktop}
              </DropdownMenuItem>
            ) : null}
            {widget.parentGroupId && availableTargetGroups.length > 0 ? (
              <DropdownMenuSeparator />
            ) : null}
            {availableTargetGroups.map((group) => (
              <DropdownMenuItem
                key={group.id}
                onClick={() => {
                  moveWidgetToGroup(widget.id, group.id);
                  toast.success(`${t.widgetWrapper.movedIntoGroupToast}: ${group.title}`);
                }}
              >
                <FolderInput className="h-3.5 w-3.5 text-slate-300" />
                {t.widgetWrapper.moveInto}
                {group.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleRemove();
        }}
        title={t.widgetWrapper.deleteWidget}
        aria-label={t.widgetWrapper.deleteWidget}
        className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-slate-200 transition-all hover:border-rose-400/70 hover:bg-rose-500 hover:text-white"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );

  const renderWidgetBody = () => (
    <WidgetErrorBoundary widgetId={widget.id} widgetLabel={displayName} onRemove={handleRemove}>
      {definition ? (
        <definition.Component
          id={widget.id}
          config={resolvedConfig}
          accentColor={effectiveAccentColor}
          glassMode={theme.glassMode}
          locale={locale}
          editMode={editMode}
          embedded={embedded}
          viewport={viewport}
          isMobile={isMobile}
          isTouch={isTouch}
          gridSize={currentGridSize}
          updateConfig={(partial) => patchWidgetConfig(widget.id, partial)}
          resizeWidget={(w, h) => resizeWidget(widget.id, w, h)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
          <PackageX className="h-6 w-6 text-amber-300" />
          <div className="text-xs font-medium text-amber-200">
            {t.widgetWrapper.unregisteredTitle} · {widget.type}
          </div>
          <p className="max-w-xs text-[11px] leading-relaxed text-slate-300">
            {t.widgetWrapper.unregisteredDesc}
          </p>
          <Button size="sm" variant="destructive" onClick={handleRemove}>
            <Trash2 className="h-3.5 w-3.5" />
            {t.widgetWrapper.removePlaceholder}
          </Button>
        </div>
      )}
    </WidgetErrorBoundary>
  );

  // Direct / frameless surface (icons, folders, icon dock): zero outer shell box!
  if (isFrameless || useMinimalChrome) {
    const isUnitTile = currentGridSize.w === 1 && currentGridSize.h === 1;
    return (
      <section
        aria-label={displayName}
        data-widget-root="true"
        data-merge-target-id={isMergeable ? widget.id : undefined}
        className="group relative flex h-full w-full items-center justify-center overflow-visible"
      >
        <div
          onPointerDown={handleEditPointerDown}
          onPointerMove={handleLongPressPointerMove}
          onPointerUp={clearLongPress}
          onPointerCancel={clearLongPress}
          onPointerLeave={clearLongPress}
          onContextMenu={clearLongPress}
          onClickCapture={handleClickCapture}
          onClick={handleEditClick}
          className={cn(
            'relative transition-transform duration-150',
            isUnitTile
              ? 'inline-flex h-full max-w-full items-center justify-center'
              : 'h-full w-full',
            editMode && [
              'animate-tile-jiggle',
              !embedded && 'cyber-drag-handle cursor-grab active:cursor-grabbing',
            ],
            mergeTargetActive &&
              'scale-110 rounded-[22px] bg-white/20 ring-2 ring-sky-300/80 shadow-[0_0_24px_rgba(56,189,248,0.45)]',
          )}
        >
          {renderWidgetBody()}

          {editMode ? (
            <button
              type="button"
              data-widget-action="true"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleRemove();
              }}
              title={t.widgetWrapper.deleteWidget}
              aria-label={t.widgetWrapper.deleteWidget}
              className="absolute -right-1.5 -top-1.5 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-slate-900/90 text-slate-200 shadow-md transition-all hover:scale-110 hover:border-rose-400/70 hover:bg-rose-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70 sm:h-5 sm:w-5"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  // Standard adjustable frosted-glass card surface
  const displayOpacity = editMode ? Math.max(24, effectiveOpacity) : effectiveOpacity;
  const displayBlur = editMode && effectiveBlurPx === 0 ? 12 : effectiveBlurPx;
  const glass = getGlassSurfaceStyle(theme.glassMode, displayOpacity, displayBlur, {
    showBorder: editMode || showBorder,
  });

  return (
    <section
      aria-label={displayName}
      data-widget-root="true"
      data-card-light={glass.isLight && displayOpacity >= 20 ? 'true' : undefined}
      onPointerDown={handleEditPointerDown}
      onPointerMove={handleLongPressPointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={clearLongPress}
      onClickCapture={handleClickCapture}
      onClick={handleEditClick}
      style={{
        backgroundColor: glass.backgroundColor,
        backdropFilter: glass.backdropFilter,
        WebkitBackdropFilter: glass.WebkitBackdropFilter,
        borderColor: editMode ? undefined : glass.borderColor,
        boxShadow: glass.boxShadow,
      }}
      className={cn(
        'group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border transition-all duration-200',
        editMode && [accent.borderActive, accent.glow, 'cursor-pointer'],
        glass.isLight && displayOpacity >= 20 ? 'text-slate-900' : 'text-slate-100',
      )}
    >
      {editMode ? (
        <div
          className={cn(
            'flex shrink-0 items-center justify-between gap-1 border-b border-white/15 bg-slate-900/75 px-2.5 py-1.5 text-slate-100',
            !embedded && 'cyber-drag-handle cursor-grab active:cursor-grabbing',
          )}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {!embedded ? (
              <GripHorizontal className={cn('h-3.5 w-3.5 shrink-0', accent.text)} />
            ) : null}
            {Icon ? <Icon className="h-3.5 w-3.5 shrink-0 text-slate-200" /> : null}
            <span className="truncate text-[11px] font-medium text-slate-100">{displayName}</span>
          </div>
          {renderCardActionButtons()}
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">{renderWidgetBody()}</div>
    </section>
  );
});
