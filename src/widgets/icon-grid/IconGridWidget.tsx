import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useState } from 'react';
import { toast } from 'sonner';
import { SiteLogo } from '@/components/shared/SiteLogo';
import { useI18n } from '@/core/i18n';
import type { WidgetRenderProps } from '@/core/registry/types';
import { useAppStore } from '@/core/store/useAppStore';
import { cn, getGlassSurfaceStyle } from '@/lib/utils';
import { IconItemEditorDialog } from './IconItemEditorDialog';
import type { IconEntry, IconGridConfig } from './schema';
import { SortableIconTile } from './SortableIconTile';

export function IconGridWidget({
  config,
  glassMode,
  editMode,
  updateConfig,
}: WidgetRenderProps<IconGridConfig>) {
  const { t } = useI18n();
  const glassBlur = useAppStore((s) => s.theme.glassBlur);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IconEntry | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const activeItem = activeDragId
    ? config.items.find((item) => item.id === activeDragId) ?? null
    : null;

  const glassStyle = config.showDockGlass
    ? getGlassSurfaceStyle(glassMode, config.dockOpacity, glassBlur, {
        showBorder: true,
      })
    : null;
  const isLightGlass = Boolean(config.showDockGlass && glassStyle?.isLight);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = config.items.findIndex((item) => item.id === active.id);
    const newIndex = config.items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    updateConfig({ items: arrayMove(config.items, oldIndex, newIndex) });
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (item: IconEntry) => {
    setEditingItem(item);
    setEditorOpen(true);
  };

  const handleDelete = (itemId: string) => {
    updateConfig({ items: config.items.filter((item) => item.id !== itemId) });
    toast.success(t.iconGrid.deletedToast);
  };

  const handleSaveItem = (draft: Omit<IconEntry, 'id'> & { id?: string }) => {
    if (draft.id) {
      updateConfig({
        items: config.items.map((item) =>
          item.id === draft.id ? { ...draft, id: draft.id } : item,
        ),
      });
      toast.success(t.iconGrid.updatedToast);
    } else {
      const created: IconEntry = {
        ...draft,
        id: `icon-${nanoid(8)}`,
      };
      updateConfig({ items: [...config.items, created] });
      toast.success(t.iconGrid.addedToast);
    }
  };

  const sizePx = config.iconSize === 'sm' ? 'h-12 w-12' : config.iconSize === 'lg' ? 'h-[72px] w-[72px]' : 'h-[60px] w-[60px]';
  const shapeRadius =
    config.iconShape === 'circle'
      ? 'rounded-full'
      : config.iconShape === 'tech-cut'
        ? 'rounded-md'
        : 'rounded-[18px]';

  return (
    <>
      <div
        style={
          glassStyle
            ? {
                backgroundColor: glassStyle.backgroundColor,
                backdropFilter: glassStyle.backdropFilter,
                WebkitBackdropFilter: glassStyle.WebkitBackdropFilter,
                borderColor: glassStyle.borderColor,
                boxShadow: glassStyle.boxShadow,
              }
            : undefined
        }
        className={cn(
          'flex h-full w-full flex-col justify-center overflow-y-auto px-4 py-3 transition-[border-color,background-color] duration-200',
          config.showDockGlass && 'rounded-3xl border',
        )}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDragId(null)}
        >
          <SortableContext
            items={config.items.map((item) => item.id)}
            strategy={rectSortingStrategy}
          >
            <div className="flex flex-wrap items-start justify-center gap-x-5 gap-y-4 sm:gap-x-7">
              {config.items.map((item) => (
                <SortableIconTile
                  key={item.id}
                  item={item}
                  iconSize={config.iconSize}
                  iconShape={config.iconShape}
                  iconOpacity={config.iconOpacity}
                  showTitle={config.showTitles}
                  openInNewTab={config.openInNewTab}
                  editMode={editMode}
                  glassMode={glassMode}
                  elevated={!config.showDockGlass}
                  isLightGlass={isLightGlass}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}

              {config.showAddButton ? (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="group/add flex flex-col items-center gap-1.5 rounded-2xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <div
                    className={cn(
                      'flex items-center justify-center border border-dashed transition-all duration-200 group-hover/add:-translate-y-0.5 group-hover/add:scale-105',
                      sizePx,
                      shapeRadius,
                      isLightGlass
                        ? 'border-slate-700/35 bg-white/30 text-slate-800 hover:border-slate-900/55 hover:bg-white/55'
                        : 'border-white/30 bg-white/[0.06] text-slate-200 hover:border-white/60 hover:bg-white/15',
                    )}
                  >
                    <Plus className="h-5 w-5" />
                  </div>
                  {config.showTitles ? (
                    <span
                      className={cn(
                        'text-[11px] font-medium leading-tight',
                        isLightGlass
                          ? 'text-slate-700'
                          : 'text-slate-200/90 [text-shadow:0_1px_6px_rgba(0,0,0,0.65)]',
                      )}
                    >
                      {t.iconGrid.addButton}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
          </SortableContext>

          <DragOverlay adjustScale={false}>
            {activeItem ? (
              <div className="flex scale-110 flex-col items-center gap-1.5 opacity-95 drop-shadow-2xl">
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
                  size={config.iconSize}
                />
                {config.showTitles ? (
                  <span
                    className={cn(
                      'max-w-[82px] truncate text-center text-[11px] font-medium',
                      isLightGlass ? 'text-slate-900' : 'text-white',
                    )}
                  >
                    {activeItem.name}
                  </span>
                ) : null}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        {config.items.length === 0 && !config.showAddButton ? (
          <p className="text-center text-xs text-slate-300/80">{t.iconGrid.emptyHint}</p>
        ) : null}
      </div>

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
