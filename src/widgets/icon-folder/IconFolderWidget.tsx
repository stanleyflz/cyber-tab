import { Check, FolderOpen, LayoutGrid, Maximize2, Pencil, Plus, Trash2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { cn } from '@/lib/utils';
import { IconItemEditorDialog } from '@/widgets/icon-grid/IconItemEditorDialog';
import type { IconEntry } from '@/widgets/icon-grid/schema';
import { normalizeTargetUrl } from '@/widgets/shortcut/logoResolver';
import { SiteLogo } from '@/widgets/shortcut/SiteLogo';
import { IconFolderModal } from './IconFolderModal';
import type { IconFolderConfig } from './schema';

export function IconFolderWidget({
  id,
  config,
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

  const previewItems = config.items.slice(0, config.items.length > 4 ? 9 : 4);
  const isThreeByThree = config.items.length > 4;

  let triggerContent = null;

  if (layoutKind === '2x1') {
    const stripItems = config.items.slice(0, 4);
    triggerContent = (
      <button
        type="button"
        onClick={handleOpenFolder}
        className="group/folder flex h-full w-full items-center justify-between gap-3 overflow-hidden rounded-[22px] border border-white/20 bg-slate-900/45 px-3.5 text-left shadow-lg backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35"
      >
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{config.title}</div>
          <div className="text-[11px] text-slate-300/80">
            {config.items.length} {isZh ? '个图标' : 'icons'}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/10 p-1.5">
          {stripItems.map((item) => (
            <SiteLogo
              key={item.id}
              name={item.name}
              url={item.url}
              iconMode={item.iconMode}
              customIconUrl={item.customIconUrl}
              bgColor={item.bgColor}
              iconOpacity={config.iconOpacity}
              tintLogoBackground={item.tintLogoBackground}
              iconShape={config.iconShape}
              size="xs"
            />
          ))}
        </div>
      </button>
    );
  } else if (layoutKind === '1x2') {
    const miniItems = config.items.slice(0, 6);
    triggerContent = (
      <button
        type="button"
        onClick={handleOpenFolder}
        className="group/folder flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[22px] border border-white/20 bg-slate-900/45 p-3 shadow-lg backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35"
      >
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-white/10 p-2">
          {miniItems.map((item) => (
            <SiteLogo
              key={item.id}
              name={item.name}
              url={item.url}
              iconMode={item.iconMode}
              customIconUrl={item.customIconUrl}
              bgColor={item.bgColor}
              iconOpacity={config.iconOpacity}
              tintLogoBackground={item.tintLogoBackground}
              iconShape={config.iconShape}
              size="xs"
            />
          ))}
        </div>
        <div className="w-full min-w-0 text-center">
          <div className="truncate text-xs font-semibold text-white">{config.title}</div>
          <div className="text-[10px] text-slate-300/80">
            {config.items.length} {isZh ? '项' : 'items'}
          </div>
        </div>
      </button>
    );
  } else if (layoutKind === '2x2' || layoutKind === '4x2') {
    const maxVisible = layoutKind === '4x2' ? 10 : 6;
    const visibleItems = config.items.slice(0, maxVisible);
    const overflowCount = Math.max(0, config.items.length - maxVisible);

    triggerContent = (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[26px] border border-white/20 bg-slate-900/45 p-3.5 shadow-xl backdrop-blur-xl">
        <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleOpenFolder}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <span className="truncate text-sm font-semibold text-white">{config.title}</span>
            <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              {config.items.length}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1" onMouseDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              aria-label={isZh ? '添加图标' : 'Add icon'}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-100 transition-colors hover:bg-white/20"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleOpenFolder}
              aria-label={isZh ? '展开集合' : 'Open folder'}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-100 transition-colors hover:bg-white/20"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div
          className={cn(
            'grid min-h-0 flex-1 content-start gap-2.5',
            layoutKind === '4x2' ? 'grid-cols-5' : 'grid-cols-3',
          )}
        >
          {visibleItems.map((item) => {
            const safeHref = normalizeTargetUrl(item.url) ?? '#';
            return (
              <a
                key={item.id}
                href={safeHref}
                target={config.openInNewTab ? '_blank' : '_self'}
                rel={config.openInNewTab ? 'noopener noreferrer' : undefined}
                draggable={false}
                onMouseDown={(e) => {
                  if (!editMode) e.stopPropagation();
                }}
                onClick={(e) => {
                  if (editMode || safeHref === '#') {
                    e.preventDefault();
                  }
                }}
                className="group/app flex flex-col items-center gap-1 transition-transform duration-150 hover:-translate-y-0.5"
              >
                <SiteLogo
                  name={item.name}
                  url={item.url}
                  iconMode={item.iconMode}
                  customIconUrl={item.customIconUrl}
                  bgColor={item.bgColor}
                  iconOpacity={config.iconOpacity}
                  tintLogoBackground={item.tintLogoBackground}
                  iconShape={config.iconShape}
                  size="sm"
                />
                {config.showTitle ? (
                  <span className="max-w-full truncate text-[10px] font-medium text-slate-200">
                    {item.name}
                  </span>
                ) : null}
              </a>
            );
          })}

          {overflowCount > 0 ? (
            <button
              type="button"
              onClick={handleOpenFolder}
              className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-white/20 bg-white/12 font-mono text-xs font-semibold text-white">
                +{overflowCount}
              </div>
              {config.showTitle ? (
                <span className="text-[10px] text-slate-300">{isZh ? '更多' : 'More'}</span>
              ) : null}
            </button>
          ) : null}
        </div>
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
          className={cn(
            'grid aspect-square shrink-0 place-items-center overflow-hidden rounded-[16px] border border-white/25 bg-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl transition-transform duration-200 ease-out group-hover/folder:-translate-y-0.5 group-hover/folder:scale-105 group-active/folder:scale-95',
            config.showTitle ? 'h-[min(60px,calc(100%-18px))]' : 'h-[min(66px,100%)]',
            isThreeByThree ? 'grid-cols-3 gap-0.5 p-1' : 'grid-cols-2 gap-1 p-1.5',
          )}
        >
          {previewItems.length === 0 ? (
            <Plus className="col-span-2 row-span-2 h-5 w-5 text-white/70" />
          ) : (
            previewItems.map((item) => (
              <SiteLogo
                key={item.id}
                name={item.name}
                url={item.url}
                iconMode={item.iconMode}
                customIconUrl={item.customIconUrl}
                bgColor={item.bgColor}
                iconOpacity={config.iconOpacity}
                tintLogoBackground={item.tintLogoBackground}
                iconShape={config.iconShape}
                size={isThreeByThree ? 'xxs' : 'xs'}
                className="h-full w-full"
              />
            ))
          )}
        </div>

        {config.showTitle ? (
          <span className="max-w-[84px] shrink-0 truncate rounded-md px-1 text-center text-[11px] font-medium leading-4 text-slate-100 [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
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
