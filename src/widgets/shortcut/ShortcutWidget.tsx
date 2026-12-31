import { Check, ExternalLink, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import type { MouseEvent } from 'react';
import { toast } from 'sonner';
import { SiteLogo } from '@/components/shared/SiteLogo';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { WidgetLayoutMenuSection } from '@/components/ui/widget-layout-menu';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';
import { extractHostname, normalizeTargetUrl } from '@/lib/logoResolver';
import { cn } from '@/lib/utils';
import type { ShortcutConfig } from './schema';

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 14;
  const g = parseInt(clean.slice(2, 4), 16) || 165;
  const b = parseInt(clean.slice(4, 6), 16) || 233;
  return `${r}, ${g}, ${b}`;
}

export function ShortcutWidget({
  id,
  config,
  glassMode,
  editMode,
  embedded,
  gridSize,
  resizeWidget,
}: WidgetRenderProps<ShortcutConfig>) {
  const { t } = useI18n();
  const openWidgetSettings = useAppStore((s) => s.openWidgetSettings);
  const removeWidget = useAppStore((s) => s.removeWidget);
  const toggleEditMode = useAppStore((s) => s.toggleEditMode);

  const safeHref = normalizeTargetUrl(config.url) ?? '#';
  const hostname = extractHostname(config.url);
  const isPill = config.themePreset === 'compact-pill';
  const isNeon = config.themePreset === 'neon-emblem';
  const rgb = hexToRgbTuple(config.bgColor);
  const tileBgAlpha = Math.max(0.28, (config.iconOpacity / 100) * 0.52);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (editMode || safeHref === '#') {
      event.preventDefault();
    }
  };

  const handleDelete = () => {
    removeWidget(id);
    toast.success(t.widgetWrapper.removedToast);
  };

  const layoutKind = embedded
    ? '1x1'
    : gridSize.w >= 3 && gridSize.h >= 2
      ? '4x2'
      : gridSize.w >= 2 && gridSize.h >= 2
        ? '2x2'
        : gridSize.w >= 2 && gridSize.h === 1
          ? '2x1'
          : gridSize.w === 1 && gridSize.h >= 2
            ? '1x2'
            : '1x1';

  const logoProps = {
    name: config.name,
    url: config.url,
    iconMode: config.iconMode,
    customIconUrl: config.customIconUrl,
    iconText: config.iconText,
    textColor: config.textColor,
    bgColor: config.bgColor,
    iconOpacity: config.iconOpacity,
    tintLogoBackground: config.tintLogoBackground,
    iconShape: config.iconShape,
    glassMode,
    neonGlow: isNeon,
  };

  let content = null;

  if (layoutKind === '2x1') {
    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        style={{
          background: `linear-gradient(135deg, rgba(${rgb}, 0.24) 0%, rgba(15, 23, 42, ${tileBgAlpha}) 100%)`,
        }}
        className="group/shortcut flex h-full w-full items-center gap-3 overflow-hidden rounded-[22px] border border-white/15 px-3.5 shadow-lg backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30"
      >
        <div className="shrink-0 transition-transform duration-200 group-hover/shortcut:scale-105">
          <SiteLogo {...logoProps} size="sm" elevated={false} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-white">{config.name}</div>
          {hostname ? (
            <div className="truncate font-mono text-[10px] text-slate-300/80">{hostname}</div>
          ) : null}
        </div>
        {!editMode ? (
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-300 opacity-0 transition-opacity group-hover/shortcut:opacity-100" />
        ) : null}
      </a>
    );
  } else if (layoutKind === '1x2') {
    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        style={{
          background: `radial-gradient(circle at 50% 28%, rgba(${rgb}, 0.34), transparent 72%), rgba(15, 23, 42, ${tileBgAlpha})`,
        }}
        className="group/shortcut flex h-full w-full flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[22px] border border-white/15 p-3 text-center shadow-lg backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30"
      >
        <div className="transition-transform duration-200 group-hover/shortcut:scale-105">
          <SiteLogo {...logoProps} size="md" elevated={false} />
        </div>
        <div className="w-full min-w-0 space-y-0.5">
          <div className="truncate text-xs font-semibold text-white">{config.name}</div>
          {hostname ? (
            <div className="truncate font-mono text-[10px] text-slate-300/75">{hostname}</div>
          ) : null}
        </div>
      </a>
    );
  } else if (layoutKind === '2x2') {
    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        style={{
          background: `radial-gradient(circle at 18% 18%, rgba(${rgb}, 0.38), transparent 68%), rgba(15, 23, 42, ${Math.min(0.66, tileBgAlpha + 0.08)})`,
        }}
        className="group/shortcut flex h-full w-full flex-col justify-between overflow-hidden rounded-[26px] border border-white/18 p-4 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="transition-transform duration-200 group-hover/shortcut:scale-105">
            <SiteLogo {...logoProps} size="md" elevated={false} />
          </div>
          {!editMode ? (
            <ExternalLink className="h-4 w-4 text-slate-300 opacity-50 transition-opacity group-hover/shortcut:opacity-100" />
          ) : null}
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="truncate text-sm font-semibold text-white">{config.name}</div>
          {hostname ? (
            <div className="truncate font-mono text-[11px] text-slate-300/80">{hostname}</div>
          ) : null}
        </div>
      </a>
    );
  } else if (layoutKind === '4x2') {
    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        style={{
          background: `radial-gradient(ellipse 65% 90% at 15% 50%, rgba(${rgb}, 0.4), transparent 70%), rgba(15, 23, 42, ${Math.min(0.66, tileBgAlpha + 0.08)})`,
        }}
        className="group/shortcut flex h-full w-full items-center gap-4 overflow-hidden rounded-[26px] border border-white/18 px-5 py-4 shadow-xl backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35"
      >
        <div className="shrink-0 transition-transform duration-200 group-hover/shortcut:scale-105">
          <SiteLogo {...logoProps} size="lg" elevated={false} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="truncate text-lg font-semibold tracking-tight text-white">
            {config.name}
          </div>
          {hostname ? (
            <div className="truncate font-mono text-xs text-slate-300/80">{hostname}</div>
          ) : null}
        </div>
        {!editMode ? (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-slate-100 opacity-70 transition-all group-hover/shortcut:bg-white/20 group-hover/shortcut:opacity-100">
            <ExternalLink className="h-4 w-4" />
          </div>
        ) : null}
      </a>
    );
  } else if (isPill) {
    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        style={{
          backgroundColor: `rgba(15, 23, 42, ${Math.max(0.22, (config.iconOpacity / 100) * 0.65)})`,
        }}
        className="group/shortcut flex max-w-full items-center gap-2.5 rounded-full border border-white/15 px-2.5 py-1.5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30"
      >
        <div className="transition-transform duration-200 group-hover/shortcut:scale-105">
          <SiteLogo {...logoProps} size="sm" elevated={false} />
        </div>
        {config.showTitle ? (
          <div className="min-w-0 pr-1.5">
            <div className="truncate text-xs font-medium text-slate-100">{config.name}</div>
            {hostname ? (
              <div className="truncate font-mono text-[10px] text-slate-400">{hostname}</div>
            ) : null}
          </div>
        ) : null}
        {!editMode ? (
          <ExternalLink className="mr-1 h-3 w-3 shrink-0 text-slate-400 opacity-0 transition-opacity group-hover/shortcut:opacity-100" />
        ) : null}
      </a>
    );
  } else {
    const unitSquareSize =
      config.iconSize === 'sm'
        ? config.showTitle
          ? 'h-[min(48px,calc(100%-18px))]'
          : 'h-[min(54px,100%)]'
        : config.iconSize === 'lg'
          ? config.showTitle
            ? 'h-[min(66px,calc(100%-18px))]'
            : 'h-[min(74px,100%)]'
          : config.showTitle
            ? 'h-[min(60px,calc(100%-18px))]'
            : 'h-[min(66px,100%)]';

    content = (
      <a
        href={safeHref}
        target={config.openInNewTab ? '_blank' : '_self'}
        rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
        className={cn(
          'group/shortcut flex max-w-full flex-col items-center justify-center gap-0.5 overflow-hidden select-none focus-visible:outline-none',
          embedded ? 'p-1' : 'h-full p-0',
        )}
      >
        {embedded ? (
          <div className="transition-transform duration-200 ease-out group-hover/shortcut:-translate-y-1 group-hover/shortcut:scale-105 group-active/shortcut:scale-95">
            <SiteLogo {...logoProps} size="sm" elevated={false} />
          </div>
        ) : (
          <div
            className={cn(
              'aspect-square shrink-0 transition-transform duration-200 ease-out group-hover/shortcut:-translate-y-0.5 group-hover/shortcut:scale-105 group-active/shortcut:scale-95',
              unitSquareSize,
            )}
          >
            <SiteLogo {...logoProps} size={config.iconSize} className="h-full w-full" />
          </div>
        )}

        {config.showTitle ? (
          <span className="max-w-[84px] shrink-0 truncate rounded-md px-1 text-center text-[11px] font-medium leading-4 text-slate-100 [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]">
            {config.name}
          </span>
        ) : null}
      </a>
    );
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{content}</ContextMenuTrigger>
      <ContextMenuContent className="w-52 rounded-2xl border-white/15 bg-slate-950/90 p-1.5 backdrop-blur-2xl">
        {!embedded ? (
          <>
            <WidgetLayoutMenuSection
              label={t.shortcut.layoutLabel}
              gridSize={gridSize}
              onSelectLayout={(w, h) => resizeWidget(w, h)}
            />
            <ContextMenuSeparator />
          </>
        ) : null}

        <ContextMenuItem onClick={() => openWidgetSettings(id)}>
          <Pencil className="h-3.5 w-3.5 text-slate-300" />
          <span>{t.shortcut.menuEdit}</span>
        </ContextMenuItem>

        <ContextMenuItem onClick={toggleEditMode}>
          {editMode ? (
            <Check className="h-3.5 w-3.5 text-sky-300" />
          ) : (
            <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
          )}
          <span>{editMode ? t.shortcut.menuFinishHome : t.shortcut.menuEditHome}</span>
        </ContextMenuItem>

        <ContextMenuItem
          onClick={() => {
            if (safeHref !== '#') {
              window.open(safeHref, '_blank', 'noopener,noreferrer');
            }
          }}
        >
          <ExternalLink className="h-3.5 w-3.5 text-slate-300" />
          <span>{t.shortcut.menuOpenNewTab}</span>
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem
          className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
          onClick={handleDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{t.shortcut.menuDelete}</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
