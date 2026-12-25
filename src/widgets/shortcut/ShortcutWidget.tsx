import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import type { MouseEvent } from 'react';
import { toast } from 'sonner';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import { extractHostname, normalizeTargetUrl } from './logoResolver';
import type { ShortcutConfig } from './schema';
import { SiteLogo } from './SiteLogo';

export function ShortcutWidget({
  id,
  config,
  editMode,
  embedded,
}: WidgetRenderProps<ShortcutConfig>) {
  const { t } = useI18n();
  const openWidgetSettings = useAppStore((s) => s.openWidgetSettings);
  const removeWidget = useAppStore((s) => s.removeWidget);

  const safeHref = normalizeTargetUrl(config.url) ?? '#';
  const hostname = extractHostname(config.url);
  const isPill = config.themePreset === 'compact-pill';
  const isNeon = config.themePreset === 'neon-emblem';

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (editMode || safeHref === '#') {
      event.preventDefault();
    }
  };

  const handleDelete = () => {
    removeWidget(id);
    toast.success(t.widgetWrapper.removedToast);
  };

  const content = isPill ? (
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
        <SiteLogo
          name={config.name}
          url={config.url}
          iconMode={config.iconMode}
          customIconUrl={config.customIconUrl}
          bgColor={config.bgColor}
          iconOpacity={config.iconOpacity}
          tintLogoBackground={config.tintLogoBackground}
          iconShape={config.iconShape}
          size="sm"
        />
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
  ) : (
    <a
      href={safeHref}
      target={config.openInNewTab ? '_blank' : '_self'}
      rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
      onClick={handleClick}
      draggable={false}
      title={editMode ? t.shortcut.editHint : `${config.name} (${hostname || config.url})`}
      className={cn(
        'group/shortcut flex flex-col items-center justify-center gap-1.5 select-none focus-visible:outline-none',
        embedded ? 'p-1' : 'p-1.5',
      )}
    >
      <div className="transition-transform duration-200 ease-out group-hover/shortcut:-translate-y-1 group-hover/shortcut:scale-105 group-active/shortcut:scale-95">
        <SiteLogo
          name={config.name}
          url={config.url}
          iconMode={config.iconMode}
          customIconUrl={config.customIconUrl}
          bgColor={config.bgColor}
          iconOpacity={config.iconOpacity}
          tintLogoBackground={config.tintLogoBackground}
          iconShape={config.iconShape}
          size={embedded ? 'sm' : config.iconSize}
          neonGlow={isNeon}
        />
      </div>

      {config.showTitle ? (
        <span className="max-w-[92px] truncate rounded-md px-1.5 py-0.5 text-center text-xs font-medium text-slate-100 [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
          {config.name}
        </span>
      ) : null}
    </a>
  );

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{content}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem
          onClick={() => {
            if (safeHref !== '#') {
              window.open(safeHref, '_blank', 'noopener,noreferrer');
            }
          }}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t.shortcut.menuOpenNewTab}
        </ContextMenuItem>
        <ContextMenuItem onClick={() => openWidgetSettings(id)}>
          <Pencil className="h-3.5 w-3.5" />
          {t.shortcut.menuEdit}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
          onClick={handleDelete}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t.shortcut.menuDelete}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
