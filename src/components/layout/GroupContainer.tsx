import * as Collapsible from '@radix-ui/react-collapsible';
import {
  ChevronDown,
  ChevronRight,
  Columns2,
  FolderKanban,
  GripHorizontal,
  Pencil,
  Plus,
  Trash2,
  Ungroup,
} from 'lucide-react';
import { type KeyboardEvent, memo, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, cn, getGlassSurfaceStyle } from '@/lib/utils';
import type { BreakpointsLayout, WidgetGroup, WidgetInstance } from '@/types/schema';
import { WidgetWrapper } from './WidgetWrapper';

interface GroupContainerProps {
  group: WidgetGroup;
  desktopWidgets?: Record<string, WidgetInstance>;
  desktopGroups?: Record<string, WidgetGroup>;
  desktopLayouts?: BreakpointsLayout;
}

const COLUMN_GRID_CLASSES: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-2 md:grid-cols-3',
  4: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
  6: 'grid-cols-3 md:grid-cols-4 xl:grid-cols-6',
};

export const GroupContainer = memo(function GroupContainer({
  group,
  desktopWidgets,
  desktopGroups,
  desktopLayouts,
}: GroupContainerProps) {
  const { t } = useI18n();
  const editMode = useAppStore((s) => s.editMode);
  const theme = useAppStore((s) => s.theme);
  const storeWidgets = useAppStore((s) => (desktopWidgets ? null : s.widgets));
  const widgets = desktopWidgets ?? storeWidgets ?? {};
  const renameGroup = useAppStore((s) => s.renameGroup);
  const setGroupColumns = useAppStore((s) => s.setGroupColumns);
  const toggleGroupCollapse = useAppStore((s) => s.toggleGroupCollapse);
  const removeGroup = useAppStore((s) => s.removeGroup);
  const openWidgetLibrary = useAppStore((s) => s.openWidgetLibrary);

  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(group.title);

  useEffect(() => {
    setDraftTitle(group.title);
  }, [group.title]);

  const accent = ACCENT_PALETTES[theme.accentColor];
  const glass = getGlassSurfaceStyle(
    theme.glassMode,
    Math.max(18, theme.cardOpacity - 8),
    theme.glassBlur,
    { showBorder: true },
  );

  const children = group.widgetIds
    .map((id) => widgets[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const commitRename = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      renameGroup(group.id, trimmed);
    } else {
      setDraftTitle(group.title);
    }
    setIsRenaming(false);
  };

  const handleRenameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      commitRename();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraftTitle(group.title);
      setIsRenaming(false);
    }
  };

  return (
    <Collapsible.Root
      open={!group.collapsed}
      onOpenChange={() => toggleGroupCollapse(group.id)}
      data-group-root="true"
      style={{
        backgroundColor: glass.backgroundColor,
        backdropFilter: glass.backdropFilter,
        WebkitBackdropFilter: glass.WebkitBackdropFilter,
        borderColor: editMode ? undefined : glass.borderColor,
        boxShadow: glass.boxShadow,
      }}
      className={cn(
        'flex h-full w-full flex-col overflow-hidden rounded-2xl border transition-[border-color,box-shadow,background-color] duration-200',
        editMode && [accent.borderActive, accent.glow],
        glass.isLight ? 'text-slate-900' : 'text-slate-100',
      )}
    >
      <header
        className={cn(
          'flex h-11 shrink-0 items-center justify-between gap-2 border-b px-3',
          group.collapsed
            ? 'border-transparent'
            : glass.isLight
              ? 'border-slate-900/10'
              : 'border-white/10',
          editMode && 'cyber-drag-handle cursor-grab bg-slate-900/45 text-white active:cursor-grabbing',
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {editMode ? <GripHorizontal className={cn('h-3.5 w-3.5 shrink-0', accent.text)} /> : null}

          <Collapsible.Trigger asChild>
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              aria-label={
                group.collapsed
                  ? `${t.group.expandAria} ${group.title}`
                  : `${t.group.collapseAria} ${group.title}`
              }
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors',
                glass.isLight && !editMode
                  ? 'text-slate-700 hover:bg-slate-900/10'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white',
              )}
            >
              {group.collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </Collapsible.Trigger>

          <FolderKanban className={cn('h-3.5 w-3.5 shrink-0', accent.text)} />

          {isRenaming ? (
            <Input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKeyDown}
              onMouseDown={(e) => e.stopPropagation()}
              autoFocus
              maxLength={40}
              aria-label={t.group.titleAria}
              className="h-7 max-w-[200px] px-2 text-xs text-slate-100"
            />
          ) : (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onDoubleClick={() => {
                if (editMode) setIsRenaming(true);
              }}
              onClick={() => {
                if (!editMode) toggleGroupCollapse(group.id);
              }}
              className="truncate text-left text-xs font-medium tracking-wide"
              title={editMode ? t.group.doubleClickHint : t.group.clickCollapseHint}
            >
              {group.title}
            </button>
          )}

          <Badge variant="secondary" className="shrink-0">
            {children.length}
          </Badge>
        </div>

        {editMode ? (
          <div className="flex shrink-0 items-center gap-0.5" onMouseDown={(e) => e.stopPropagation()}>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              title={t.group.renameTitle}
              onClick={() => setIsRenaming(true)}
            >
              <Pencil className="h-3 w-3" />
            </Button>

            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              title={t.group.addToGroup}
              onClick={() => openWidgetLibrary(group.id)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" className="h-6 w-6" title={t.group.columnLayout}>
                  <Columns2 className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t.group.columnsTitle}</DropdownMenuLabel>
                {[1, 2, 3, 4, 6].map((cols) => (
                  <DropdownMenuItem key={cols} onClick={() => setGroupColumns(group.id, cols)}>
                    <span className={cn(group.columns === cols && accent.text)}>
                      {cols} {t.group.columnUnit} {group.columns === cols ? '✓' : ''}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                  title={t.group.deleteGroup}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t.group.deleteMenuTitle}</DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => {
                    removeGroup(group.id, 'ungroup');
                    toast.success(t.group.ungroupedToast);
                  }}
                >
                  <Ungroup className="h-3.5 w-3.5 text-sky-300" />
                  {t.group.ungroupOnly}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
                  onClick={() => {
                    removeGroup(group.id, 'delete-children');
                    toast.success(t.group.deletedAllToast);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.group.deleteAll}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </header>

      <Collapsible.Content
        forceMount
        hidden={group.collapsed}
        className={cn('min-h-0 flex-1 overflow-y-auto p-2.5', group.collapsed && 'hidden')}
      >
        {children.length === 0 ? (
          <div className="flex h-full min-h-[96px] items-center justify-center rounded-xl border border-dashed border-white/20 p-4">
            <Button
              size="icon"
              variant="outline"
              onClick={() => openWidgetLibrary(group.id)}
              title={t.group.emptyAdd}
              aria-label={t.group.emptyAdd}
              className="h-10 w-10 rounded-full"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div
            className={cn(
              'grid h-full auto-rows-[minmax(104px,1fr)] gap-2.5',
              COLUMN_GRID_CLASSES[group.columns] ?? COLUMN_GRID_CLASSES[2],
            )}
          >
            {children.map((widget, index) => (
              <WidgetWrapper
                key={widget.id}
                widget={widget}
                embedded
                groupIndex={index}
                groupTotal={children.length}
                desktopGroups={desktopGroups}
                desktopLayouts={desktopLayouts}
              />
            ))}
          </div>
        )}
      </Collapsible.Content>
    </Collapsible.Root>
  );
});
