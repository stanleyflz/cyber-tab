import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/core/i18n';
import { resolveWidgetMeta, type WidgetCategory, widgetRegistry } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';

export function WidgetLibraryModal() {
  const { locale, t } = useI18n();
  const open = useAppStore((s) => s.libraryOpen);
  const targetGroupId = useAppStore((s) => s.libraryTargetGroupId);
  const groups = useAppStore((s) => s.groups);
  const closeWidgetLibrary = useAppStore((s) => s.closeWidgetLibrary);
  const addWidget = useAppStore((s) => s.addWidget);

  const [category, setCategory] = useState<WidgetCategory | 'all'>('all');
  const [keyword, setKeyword] = useState('');

  const targetGroup = targetGroupId ? groups[targetGroupId] : undefined;

  const allWidgets = widgetRegistry.getAll();
  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return allWidgets.filter((def) => {
      if (category !== 'all' && def.category !== category) return false;
      const meta = resolveWidgetMeta(def, locale, t);
      if (!q) return true;
      return (
        meta.name.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q) ||
        def.type.toLowerCase().includes(q)
      );
    });
  }, [allWidgets, category, keyword, locale, t]);

  const categories = useMemo(() => {
    const present = new Set<WidgetCategory>();
    for (const def of allWidgets) {
      present.add(def.category);
    }
    return ['all', ...Array.from(present)] as Array<WidgetCategory | 'all'>;
  }, [allWidgets]);

  const handleAdd = (type: string, name: string) => {
    const createdId = addWidget(type, targetGroup?.id ?? null);
    if (createdId) {
      toast.success(
        targetGroup
          ? `${t.library.addedToGroupToast}: ${name}`
          : `${t.library.addedToDesktopToast}: ${name}`,
      );
      closeWidgetLibrary();
    }
  };

  const addLabel = targetGroup ? t.library.addToGroup : t.library.addToDesktop;

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? closeWidgetLibrary() : undefined)}>
      <DialogContent className="max-w-3xl">
        <DialogHeader className="flex-row items-center gap-2 space-y-0">
          <DialogTitle>{t.library.title}</DialogTitle>
          {targetGroup ? (
            <Badge variant="default" className="text-[10px]">
              {targetGroup.title}
            </Badge>
          ) : null}
        </DialogHeader>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={category}
            onValueChange={(value) => setCategory(value as WidgetCategory | 'all')}
          >
            <TabsList className="scrollbar-none max-w-full flex-nowrap overflow-x-auto sm:flex-wrap">
              {categories.map((cat) => (
                <TabsTrigger key={cat} value={cat}>
                  {t.categories[cat]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-48">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t.library.searchPlaceholder}
              className="h-8 pl-8 text-xs"
              aria-label={t.library.searchAria}
            />
          </div>
        </div>

        <ScrollArea className="max-h-[420px]">
          {filtered.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/15 text-xs text-slate-400">
              {t.library.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filtered.map((def) => {
                const Icon = def.icon;
                const meta = resolveWidgetMeta(def, locale, t);
                return (
                  <div
                    key={def.type}
                    title={meta.description}
                    className="group/card flex items-start justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 transition-colors hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-200">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-slate-100">
                            {meta.name}
                          </h3>
                          <Badge variant="secondary" className="shrink-0 text-[10px]">
                            {def.defaultSize.w}×{def.defaultSize.h}
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(def.type, meta.name)}
                      title={addLabel}
                      aria-label={`${addLabel}: ${meta.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-300/40 bg-sky-400/20 text-sky-100 transition-all hover:scale-105 hover:border-sky-200/70 hover:bg-sky-400/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
