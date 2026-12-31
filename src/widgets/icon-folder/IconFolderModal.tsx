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
import { arrayMove, rectSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { type KeyboardEvent, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useI18n } from '@/core/i18n';
import type { IconEntry } from '@/widgets/icon-grid/schema';
import { SortableIconTile } from '@/widgets/icon-grid/SortableIconTile';
import { SiteLogo } from '@/components/shared/SiteLogo';
import type { IconFolderConfig } from './schema';

interface IconFolderModalProps {
  open: boolean;
  config: IconFolderConfig;
  editMode: boolean;
  onOpenChange: (open: boolean) => void;
  onRename: (title: string) => void;
  onReorder: (items: IconEntry[]) => void;
  onRequestAdd: () => void;
  onRequestEdit: (item: IconEntry) => void;
  onDelete: (itemId: string) => void;
}

export function IconFolderModal({
  open,
  config,
  editMode,
  onOpenChange,
  onRename,
  onReorder,
  onRequestAdd,
  onRequestEdit,
  onDelete,
}: IconFolderModalProps) {
  const { locale } = useI18n();
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(config.title);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    setDraftTitle(config.title);
  }, [config.title]);

  useEffect(() => {
    if (!open) {
      setEditingTitle(false);
      setActiveId(null);
    }
  }, [open]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
  );

  const commitTitle = () => {
    const trimmed = draftTitle.trim().slice(0, 24);
    if (trimmed) {
      onRename(trimmed);
    } else {
      setDraftTitle(config.title);
    }
    setEditingTitle(false);
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      commitTitle();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraftTitle(config.title);
      setEditingTitle(false);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIdx = config.items.findIndex((i) => i.id === active.id);
    const newIdx = config.items.findIndex((i) => i.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    onReorder(arrayMove(config.items, oldIdx, newIdx));
  };

  const activeItem = activeId ? config.items.find((i) => i.id === activeId) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onContextMenu={(e) => e.stopPropagation()}
        className="max-w-xl rounded-[30px] p-6 shadow-2xl"
      >
        <div
          data-dialog-drag-handle="true"
          className="mb-2 flex cursor-grab select-none items-center justify-center gap-2 pr-6 active:cursor-grabbing"
        >
          {editingTitle ? (
            <Input
              autoFocus
              value={draftTitle}
              maxLength={24}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={handleTitleKeyDown}
              aria-label={locale === 'zh' ? '集合名称' : 'Folder Name'}
              className="h-9 max-w-[220px] rounded-xl text-center text-base font-semibold"
            />
          ) : (
            <>
              <DialogTitle asChild>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  title={
                    locale === 'zh'
                      ? '点击重命名 · 按住图标拖动排序 · 拖动顶部移动弹窗'
                      : 'Click to rename · Drag icons to reorder · Drag header to move'
                  }
                  className="rounded-xl px-3 py-1 text-lg font-semibold tracking-wide text-white transition-colors hover:bg-white/10"
                >
                  {config.title}
                </button>
              </DialogTitle>
              <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {config.items.length}
              </span>
            </>
          )}
        </div>

        <ScrollArea className="max-h-[56vh] px-1 py-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={config.items.map((i) => i.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
                {config.items.map((item) => (
                  <SortableIconTile
                    key={item.id}
                    item={item}
                    iconSize="md"
                    iconShape={config.iconShape}
                    iconOpacity={config.iconOpacity}
                    showTitle
                    openInNewTab={config.openInNewTab}
                    editMode={editMode}
                    isLightGlass={false}
                    onEdit={onRequestEdit}
                    onDelete={onDelete}
                  />
                ))}

                <div className="flex flex-col items-center justify-start">
                  <button
                    type="button"
                    onClick={onRequestAdd}
                    title={locale === 'zh' ? '添加图标' : 'Add icon'}
                    aria-label={locale === 'zh' ? '添加图标' : 'Add icon'}
                    className="flex h-[60px] w-[60px] items-center justify-center rounded-[18px] border border-dashed border-white/30 bg-white/[0.06] text-slate-200 transition-all hover:scale-105 hover:border-white/60 hover:bg-white/12 hover:text-white"
                  >
                    <Plus className="h-6 w-6" />
                  </button>
                </div>
              </div>
            </SortableContext>

            <DragOverlay dropAnimation={{ duration: 180, easing: 'ease-out' }}>
              {activeItem ? (
                <div className="flex flex-col items-center gap-1.5 opacity-95">
                  <SiteLogo
                    name={activeItem.name}
                    url={activeItem.url}
                    iconMode={activeItem.iconMode}
                    customIconUrl={activeItem.customIconUrl}
                    iconText={activeItem.iconText}
                    textColor={activeItem.textColor}
                    bgColor={activeItem.bgColor}
                    iconOpacity={config.iconOpacity}
                    tintLogoBackground={activeItem.tintLogoBackground}
                    iconShape={config.iconShape}
                    size="md"
                  />
                  <span className="max-w-[84px] truncate text-xs font-medium text-white">
                    {activeItem.name}
                  </span>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
