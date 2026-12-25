import { Check, FolderOpen, FolderOutput, LayoutGrid, Pencil, Plus, Trash2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useState } from 'react';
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
import type { WidgetRenderProps } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';
import { normalizeTargetUrl } from '@/lib/logoResolver';
import { cn, getGlassSurfaceStyle } from '@/lib/utils';
import { IconItemEditorDialog } from '@/widgets/icon-grid/IconItemEditorDialog';
import type { IconEntry } from '@/widgets/icon-grid/schema';
import { IconFolderModal } from './IconFolderModal';
import type { IconFolderConfig } from './schema';

export function IconFolderWidget({
  id,
  config,
  glassMode,
  locale,
  editMode,
  embedded,
  gridSize,
  resizeWidget,
  updateConfig,
}: WidgetRenderProps<IconFolderConfig>) {
  const openWidgetSettings = useAppStore((s) => s.openWidgetSettings);
  const removeWidget = useAppStore((s) => s.removeWidget);
  const toggleEditMode = useAppStore((s) => s.toggleEditMode);
  const releaseFolder = useAppStore((s) => s.releaseFolder);
  const glassBlur = useAppStore((s) => s.theme.glassBlur);
  const cardOpacity = useAppStore((s) => s.theme.cardOpacity);

  const [folderOpen, setFolderOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IconEntry | null>(null);

  const isZh = locale === 'zh';

  const handleOpenFolder = () => {
    if (editMode) return;
    setFolderOpen(true);
  };

  const handleSaveItem = (payload: Omit<IconEntry, 'id'> & { id?: string }) => {
    if (payload.id) {
      const nextItems = config.items.map((entry) =>
        entry.id === payload.id ? { ...entry, ...payload, id: payload.id } : entry,
      );
      updateConfig({ items: nextItems });
      toast.success(isZh ? '已更新图标' : 'Icon updated');
    } else {
      const created: IconEntry = {
        ...payload,
        id: `fi-${nanoid(8)}`,
      };
      updateConfig({ items: [...config.items, created] });
      toast.success(isZh ? '已添加到集合' : 'Added to folder');
    }
  };

  const handleDeleteItem = (itemId: string) => {
    updateConfig({ items: config.items.filter((i) => i.id !== itemId) });
    toast.success(isZh ? '已删除图标' : 'Icon deleted');
  };

  const handleDeleteFolder = () => {
    removeWidget(id);
    toast.success(isZh ? '已删除图标集合' : 'Folder deleted');
  };

  const handleReleaseFolder = () => {
    setFolderOpen(false);
    const count = releaseFolder(id);
    toast.success(
      isZh ? `已释放 ${count} 个图标到桌面` : `Released ${count} icon(s) to the desktop`,
    );
  };

  const isExpanded = !embedded && (gridSize.w > 1 || gridSize.h > 1);
  const folderGlass = getGlassSurfaceStyle(
    glassMode,
    Math.max(26, Math.min(72, cardOpacity)),
    glassBlur,
    { showBorder: true },
  );
  const folderShadow =
    glassMode === 'light-frost'
      ? '0 4px 14px rgba(15, 23, 42, 0.1)'
      : glassMode === 'crystal'
        ? '0 4px 16px rgba(2, 6, 23, 0.14), inset 0 1px 0 rgba(255,255,255,0.22)'
        : '0 4px 16px rgba(2, 6, 23, 0.2)';

  const previewItems = config.items.slice(0, config.items.length > 4 ? 9 : 4);
  const isThreeByThree = config.items.length > 4;

  let triggerContent = null;

  if (isExpanded) {
    const cols = Math.max(1, gridSize.w);
    const rows = Math.max(1, gridSize.h);
    const capacity = cols * rows;
    const hasOverflow = config.items.length > capacity;
    const visibleItems = config.items.slice(0, hasOverflow ? capacity - 1 : capacity);
    const overflowItems = hasOverflow ? config.items.slice(capacity - 1) : [];
    const overflowPreview = overflowItems.slice(0, overflowItems.length > 4 ? 9 : 4);
    const overflowIsNine = overflowItems.length > 4;
    const iconBoxClass =
      'aspect-square h-[min(56px,100cqw,100cqh)] w-[min(56px,100cqw,100cqh)] shrink-0';

    triggerContent = (
      <div
        title={editMode ? (isZh ? '拖拽移动或右键调整布局' : 'Drag or right-click') : undefined}
        className="group/folder flex h-full w-full min-w-0 flex-col items-center gap-0.5 overflow-hidden select-none"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenFolder}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenFolder();
            }
          }}
          aria-label={isZh ? `打开集合 ${config.title}` : `Open folder ${config.title}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            backgroundColor: folderGlass.backgroundColor,
            backdropFilter: folderGlass.backdropFilter,
            WebkitBackdropFilter: folderGlass.WebkitBackdropFilter,
            borderColor: folderGlass.borderColor,
            boxShadow: folderShadow,
          }}
          className="grid min-h-0 w-full flex-1 cursor-pointer gap-1 overflow-hidden rounded-[22px] border p-1.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:rounded-[26px] sm:p-2"
        >
          {config.items.length === 0 ? (
            <div className="col-span-full row-span-full flex items-center justify-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (editMode) return;
                  setEditingItem(null);
                  setEditorOpen(true);
                }}
                aria-label={isZh ? '添加图标' : 'Add icon'}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white/80 transition-colors hover:bg-white/25"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          ) : null}

          {visibleItems.map((item) => {
            const safeHref = normalizeTargetUrl(item.url) ?? '#';
            return (
              <div
                key={item.id}
                className="flex min-h-0 min-w-0 items-center justify-center [container-type:size]"
              >
                <a
                  href={safeHref}
                  target={config.openInNewTab ? '_blank' : '_self'}
                  rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
                  draggable={false}
                  title={item.name}
                  onMouseDown={(e) => {
                    if (!editMode) e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editMode || safeHref === '#') {
                      e.preventDefault();
                    }
                  }}
                  className={cn(
                    iconBoxClass,
                    'block transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 active:scale-95',
                  )}
                >
                  <SiteLogo
                    name={item.name}
                    url={item.url}
                    iconMode={item.iconMode}
                    customIconUrl={item.customIconUrl}
                    iconText={item.iconText}
                    textColor={item.textColor}
                    bgColor={item.bgColor}
                    iconOpacity={config.iconOpacity}
                    tintLogoBackground={item.tintLogoBackground}
                    iconShape={config.iconShape}
                    size="md"
                    glassMode={glassMode}
                    elevated={false}
                    className="h-full w-full"
                  />
                </a>
              </div>
            );
          })}

          {hasOverflow ? (
            <div className="flex min-h-0 min-w-0 items-center justify-center [container-type:size]">
              <div
                title={isZh ? `还有 ${overflowItems.length} 个` : `${overflowItems.length} more`}
                className={cn(
                  iconBoxClass,
                  'grid place-items-center overflow-hidden rounded-[14px] border border-white/20 bg-white/10',
                  overflowIsNine ? 'grid-cols-3 gap-0.5 p-1' : 'grid-cols-2 gap-1 p-1.5',
                )}
              >
                {overflowPreview.map((item) => (
                  <SiteLogo
                    key={item.id}
                    name={item.name}
                    url={item.url}
                    iconMode={item.iconMode}
                    customIconUrl={item.customIconUrl}
                    iconText={item.iconText}
                    textColor={item.textColor}
                    bgColor={item.bgColor}
                    iconOpacity={config.iconOpacity}
                    tintLogoBackground={item.tintLogoBackground}
                    iconShape={config.iconShape}
                    size={overflowIsNine ? 'xxs' : 'xs'}
                    className="h-full w-full"
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {config.showTitle ? (
          <span className="max-w-full shrink-0 truncate rounded-md px-1 text-center text-[11px] font-medium leading-4 text-slate-100 [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]">
            {config.title}
          </span>
        ) : null}
      </div>
    );
  } else {
    triggerContent = (
      <button
        type="button"
        onClick={handleOpenFolder}
        title={editMode ? (isZh ? '拖拽移动或右键调整布局' : 'Drag or right-click') : config.title}
        className="group/folder flex h-full max-w-full flex-col items-center justify-center gap-0.5 overflow-hidden p-0 select-none focus-visible:outline-none"
      >
        <div
          style={{
            backgroundColor: folderGlass.backgroundColor,
            backdropFilter: folderGlass.backdropFilter,
            WebkitBackdropFilter: folderGlass.WebkitBackdropFilter,
            borderColor: folderGlass.borderColor,
            boxShadow: folderShadow,
          }}
          className={cn(
            'grid aspect-square shrink-0 place-items-center overflow-hidden rounded-[16px] border transition-transform duration-200 ease-out group-hover/folder:-translate-y-0.5 group-hover/folder:scale-105 group-active/folder:scale-95',
            config.showTitle ? 'h-[min(60px,calc(100%-18px))]' : 'h-[min(66px,100%)]',
            isThreeByThree ? 'grid-cols-3 gap-0.5 p-1' : 'grid-cols-2 gap-1 p-1.5',
          )}
        >
          {previewItems.length === 0 ? (
            <Plus
              className={cn(
                'col-span-2 row-span-2 h-5 w-5',
                folderGlass.isLight ? 'text-slate-700/75' : 'text-white/75',
              )}
            />
          ) : (
            previewItems.map((item) => (
              <SiteLogo
                key={item.id}
                name={item.name}
                url={item.url}
                iconMode={item.iconMode}
                customIconUrl={item.customIconUrl}
                iconText={item.iconText}
                textColor={item.textColor}
                bgColor={item.bgColor}
                iconOpacity={config.iconOpacity}
                tintLogoBackground={item.tintLogoBackground}
                iconShape={config.iconShape}
                size={isThreeByThree ? 'xxs' : 'xs'}
                glassMode={glassMode}
                elevated={false}
                className="h-full w-full"
              />
            ))
          )}
        </div>

        {config.showTitle ? (
          <span className="max-w-[84px] shrink-0 truncate rounded-md px-1 text-center text-[11px] font-medium leading-4 text-slate-100 [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]">
            {config.title}
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{triggerContent}</ContextMenuTrigger>
        <ContextMenuContent className="w-52 rounded-2xl border-white/15 bg-slate-950/90 p-1.5 backdrop-blur-2xl">
          {!embedded ? (
            <>
              <WidgetLayoutMenuSection
                label={isZh ? '布局' : 'Layout'}
                gridSize={gridSize}
                onSelectLayout={(w, h) => resizeWidget(w, h)}
              />
              <ContextMenuSeparator />
            </>
          ) : null}

          <ContextMenuItem onClick={() => setFolderOpen(true)}>
            <FolderOpen className="h-3.5 w-3.5 text-sky-300" />
            <span>{isZh ? '打开集合' : 'Open Folder'}</span>
          </ContextMenuItem>

          <ContextMenuItem
            onClick={() => {
              setEditingItem(null);
              setEditorOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5 text-slate-300" />
            <span>{isZh ? '添加图标' : 'Add Icon'}</span>
          </ContextMenuItem>

          <ContextMenuItem onClick={() => openWidgetSettings(id)}>
            <Pencil className="h-3.5 w-3.5 text-slate-300" />
            <span>{isZh ? '编辑集合' : 'Edit Folder'}</span>
          </ContextMenuItem>

          <ContextMenuItem onClick={toggleEditMode}>
            {editMode ? (
              <Check className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
            )}
            <span>
              {editMode
                ? isZh
                  ? '完成编辑'
                  : 'Done Editing'
                : isZh
                  ? '编辑主页'
                  : 'Edit Home'}
            </span>
          </ContextMenuItem>

          <ContextMenuSeparator />

          {!embedded ? (
            <ContextMenuItem onClick={handleReleaseFolder}>
              <FolderOutput className="h-3.5 w-3.5 text-slate-300" />
              <span>{isZh ? '释放' : 'Release'}</span>
            </ContextMenuItem>
          ) : null}

          <ContextMenuItem
            className="text-rose-300 focus:bg-rose-500/20 focus:text-rose-100"
            onClick={handleDeleteFolder}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isZh ? '删除' : 'Delete'}</span>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <IconFolderModal
        open={folderOpen}
        config={config}
        editMode={editMode}
        onOpenChange={setFolderOpen}
        onRename={(title) => updateConfig({ title })}
        onReorder={(items) => updateConfig({ items })}
        onRequestAdd={() => {
          setEditingItem(null);
          setEditorOpen(true);
        }}
        onRequestEdit={(item) => {
          setEditingItem(item);
          setEditorOpen(true);
        }}
        onDelete={handleDeleteItem}
      />

      <IconItemEditorDialog
        open={editorOpen}
        initialItem={editingItem}
        iconShape={config.iconShape}
        iconOpacity={config.iconOpacity}
        onOpenChange={setEditorOpen}
        onSave={handleSaveItem}
      />
    </>
  );
}
