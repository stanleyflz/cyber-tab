import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? closeWidgetLibrary() : undefined)}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t.library.title}</DialogTitle>
          <DialogDescription>
            {targetGroup
              ? `${t.library.targetGroupPrefix}${targetGroup.title}`
              : t.library.subtitle}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={category}
            onValueChange={(value) => setCategory(value as WidgetCategory | 'all')}
          >
            <TabsList className="flex-wrap">
              {categories.map((cat) => (
                <TabsTrigger key={cat} value={cat}>
                  {t.categories[cat]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t.library.searchPlaceholder}
              className="pl-8"
              aria-label={t.library.searchAria}
            />
          </div>
        </div>

        <ScrollArea className="max-h-[420px] pr-2">
          {filtered.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-white/15 text-sm text-slate-400">
              {t.library.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filtered.map((def) => {
                const Icon = def.icon;
                const meta = resolveWidgetMeta(def, locale, t);
                return (
                  <div
                    key={def.type}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-4 transition-colors hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-200">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-slate-100">{meta.name}</h3>
                            <p className="text-[11px] text-slate-400">
                              {t.categories[def.category]}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary">
                          {def.defaultSize.w}×{def.defaultSize.h}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">{meta.description}</p>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleAdd(def.type, meta.name)}
                      className="w-full"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {targetGroup ? t.library.addToGroup : t.library.addToDesktop}
                    </Button>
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
