import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import type { MouseEvent } from 'react';
import { SiteLogo } from '@/components/shared/SiteLogo';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { useI18n } from '@/core/i18n';
import { normalizeTargetUrl } from '@/lib/logoResolver';
import { cn } from '@/lib/utils';
import type { GlassMode } from '@/types/schema';
import type { ShortcutShape, ShortcutSize } from '@/widgets/shortcut/schema';
import type { IconEntry } from './schema';

interface SortableIconTileProps {
  item: IconEntry;
  iconSize: ShortcutSize;
  iconShape: ShortcutShape;
  iconOpacity: number;
  showTitle: boolean;
  openInNewTab: boolean;
  editMode: boolean;
  glassMode?: GlassMode;
  elevated?: boolean;
  isLightGlass: boolean;
  onEdit: (item: IconEntry) => void;
  onDelete: (itemId: string) => void;
}

export function SortableIconTile({
  item,
  iconSize,
  iconShape,
  iconOpacity,
  showTitle,
  openInNewTab,
  editMode,
  glassMode = 'dark-frost',
  elevated = true,
  isLightGlass,
  onEdit,
  onDelete,
}: SortableIconTileProps) {
  const { t } = useI18n();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const safeHref = normalizeTargetUrl(item.url) ?? '#';
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (editMode || isDragging || safeHref === '#') {
      event.preventDefault();
    }
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          ref={setNodeRef}
          style={style}
          className={cn(
            'group/tile relative flex flex-col items-center justify-start',
            isDragging && 'z-30 opacity-30',
          )}
          onMouseDown={(e) => {
            // Let @dnd-kit own pointer dragging on icon tiles without fighting the canvas grid.
            if (!editMode) {
              e.stopPropagation();
            }
          }}
        >
          {/* Floating edit badges visible during Edit Mode */}
          {editMode ? (
            <>
              <button
                type="button"
                aria-label={t.iconGrid.editIcon}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(item);
                }}
                className="absolute -left-0.5 -top-1 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-slate-900/90 text-slate-100 shadow-md transition-transform hover:scale-110"
              >
                <Pencil className="h-2.5 w-2.5" />
              </button>
              <button
                type="button"
                aria-label={t.iconGrid.deleteIcon}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
                }}
                className="absolute -right-0.5 -top-1 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-rose-500/90 text-white shadow-md transition-transform hover:scale-110"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </>
          ) : null}

          <a
            href={safeHref}
            target={openInNewTab ? '_blank' : '_self'}
            rel={openInNewTab ? 'noopener noreferrer' : undefined}
            onClick={handleLinkClick}
            draggable={false}
            title={editMode ? t.iconGrid.editIcon : item.name}
            {...(!editMode ? { ...attributes, ...listeners } : {})}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-2xl p-1 outline-none select-none focus-visible:ring-2 focus-visible:ring-white/50',
              !editMode && 'cursor-grab active:cursor-grabbing',
            )}
          >
            <div className="transition-transform duration-200 ease-out group-hover/tile:-translate-y-1 group-hover/tile:scale-105 group-active/tile:scale-95">
              <SiteLogo
                name={item.name}
                url={item.url}
                iconMode={item.iconMode}
                customIconUrl={item.customIconUrl}
                iconText={item.iconText}
                textColor={item.textColor}
                bgColor={item.bgColor}
                iconOpacity={iconOpacity}
                tintLogoBackground={item.tintLogoBackground}
                iconShape={iconShape}
                size={iconSize}
                glassMode={glassMode}
                elevated={elevated}
              />
            </div>

            {showTitle ? (
              <span
                className={cn(
                  'max-w-[78px] truncate text-center text-[11px] font-medium leading-tight',
                  isLightGlass
                    ? 'text-slate-900'
                    : 'text-slate-100 [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]',
                )}
              >
                {item.name}
              </span>
            ) : null}
          </a>
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent>
        <ContextMenuItem
          onClick={() => {
            if (safeHref !== '#') {
              window.open(safeHref, '_blank', 'noopener,noreferrer');
            }
          }}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t.iconGrid.openNewTab}
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onEdit(item)}>
          <Pencil className="h-3.5 w-3.5" />
          {t.iconGrid.editIcon}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t.iconGrid.deleteIcon}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
