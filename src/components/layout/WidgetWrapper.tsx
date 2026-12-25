import {
  ArrowDown,
  ArrowUp,
  FolderInput,
  FolderOutput,
  GripHorizontal,
  PackageX,
  Settings2,
  Trash2,
} from 'lucide-react';
import { useMemo } from 'react';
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
import type { WidgetInstance } from '@/types/schema';
import { WidgetErrorBoundary } from './WidgetErrorBoundary';

interface WidgetWrapperProps {
  widget: WidgetInstance;
  embedded?: boolean;
  groupIndex?: number;
  groupTotal?: number;
}

export function WidgetWrapper({
  widget,
  embedded = false,
  groupIndex = 0,
  groupTotal = 1,
}: WidgetWrapperProps) {
  const { locale, t } = useI18n();
  const editMode = useAppStore((s) => s.editMode);
  const theme = useAppStore((s) => s.theme);
  const groups = useAppStore((s) => s.groups);
  const layouts = useAppStore((s) => s.layouts);
  const openWidgetSettings = useAppStore((s) => s.openWidgetSettings);
  const removeWidget = useAppStore((s) => s.removeWidget);
  const patchWidgetConfig = useAppStore((s) => s.patchWidgetConfig);
  const resizeWidget = useAppStore((s) => s.resizeWidget);
  const moveWidgetToGroup = useAppStore((s) => s.moveWidgetToGroup);
  const extractWidgetFromGroup = useAppStore((s) => s.extractWidgetFromGroup);
  const reorderGroupWidget = useAppStore((s) => s.reorderGroupWidget);

  const definition = widgetRegistry.get(widget.type);
  const isFrameless = definition?.surface === 'frameless';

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
    const entry = layouts.lg.find((item) => item.i === widget.id);
    if (entry) {
      return { w: entry.w, h: entry.h };
    }
    return definition?.defaultSize ?? { w: 1, h: 1 };
  }, [layouts.lg, widget.id, definition]);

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

  const renderActionButtons = (compact: boolean) => (
    <div className="flex shrink-0 items-center gap-0.5" onMouseDown={(e) => e.stopPropagation()}>
      {embedded && widget.parentGroupId ? (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="h-5 w-5"
            title={t.widgetWrapper.moveUp}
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
            disabled={groupIndex >= groupTotal - 1}
            onClick={() => reorderGroupWidget(widget.parentGroupId!, widget.id, 'next')}
          >
            <ArrowDown className="h-3 w-3" />
          </Button>
        </>
      ) : null}

      <Button
        size="icon"
        variant="ghost"
        className={compact ? 'h-5 w-5 rounded-full' : 'h-6 w-6'}
        title={t.widgetWrapper.settings}
        onClick={() => openWidgetSettings(widget.id)}
      >
        <Settings2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </Button>

      {availableTargetGroups.length > 0 || widget.parentGroupId ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className={compact ? 'h-5 w-5 rounded-full' : 'h-6 w-6'}
              title={t.widgetWrapper.moveGroup}
            >
              {widget.parentGroupId ? (
                <FolderOutput className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
              ) : (
                <FolderInput className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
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

      <Button
        size="icon"
        variant="ghost"
        className={cn(
          'text-rose-300 hover:bg-rose-500/20 hover:text-rose-200',
          compact ? 'h-5 w-5 rounded-full' : 'h-6 w-6',
        )}
        title={t.widgetWrapper.deleteWidget}
        onClick={handleRemove}
      >
        <Trash2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </Button>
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

  // Frameless surface mode (icons, draggable icon dock, stickers)
  if (isFrameless) {
    return (
      <section
        aria-label={displayName}
        className={cn(
          'group relative flex h-full w-full flex-col overflow-visible rounded-3xl transition-all duration-200',
          editMode &&
            cn(
              'border border-dashed border-white/45 bg-slate-900/20 backdrop-blur-sm',
              !embedded && 'cyber-drag-handle cursor-grab active:cursor-grabbing',
            ),
        )}
      >
        {editMode ? (
          <div className="absolute -right-1 -top-2.5 z-20 flex items-center rounded-full border border-white/20 bg-slate-900/85 px-1 py-0.5 shadow-lg backdrop-blur-md">
            {renderActionButtons(true)}
          </div>
        ) : null}

        <div className="relative flex h-full w-full items-center justify-center">
          {renderWidgetBody()}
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
      data-card-light={glass.isLight && displayOpacity >= 20 ? 'true' : undefined}
      style={{
        backgroundColor: glass.backgroundColor,
        backdropFilter: glass.backdropFilter,
        WebkitBackdropFilter: glass.WebkitBackdropFilter,
        borderColor: editMode ? undefined : glass.borderColor,
        boxShadow: glass.boxShadow,
      }}
      className={cn(
        'group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border transition-all duration-200',
        editMode && [accent.borderActive, accent.glow],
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
          {renderActionButtons(false)}
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">{renderWidgetBody()}</div>
    </section>
  );
}
