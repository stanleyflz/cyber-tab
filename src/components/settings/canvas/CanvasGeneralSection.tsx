import { Check, EyeOff, FolderPlus, Languages, LayoutGrid, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';

export function CanvasGeneralSection() {
  const { locale, setLocale, t } = useI18n();
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const setCleanScreen = useAppStore((s) => s.setCleanScreen);
  const openWidgetLibrary = useAppStore((s) => s.openWidgetLibrary);
  const addGroup = useAppStore((s) => s.addGroup);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);

  const handleToggleEdit = () => {
    const next = !editMode;
    setEditMode(next);
    setCanvasSettingsOpen(false);
  };

  const handleCleanScreen = () => {
    setCanvasSettingsOpen(false);
    setCleanScreen(true);
    toast(t.contextMenu.cleanScreenHint);
  };

  const handleAddWidget = () => {
    setCanvasSettingsOpen(false);
    openWidgetLibrary(null);
  };

  const handleAddGroup = () => {
    addGroup(t.contextMenu.newGroupDefault);
    setEditMode(true);
    setCanvasSettingsOpen(false);
    toast.success(t.contextMenu.newGroupCreated);
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-sky-300" />
          <div className="text-xs font-medium text-slate-200">
            {t.canvasSettings.languageCardTitle}
          </div>
        </div>
        <p className="text-[11px] text-slate-400">{t.canvasSettings.languageCardDesc}</p>

        <div className="grid grid-cols-2 gap-2.5">
          {(['zh', 'en'] as const).map((item) => {
            const active = locale === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setLocale(item)}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-all',
                  active
                    ? 'border-sky-300/60 bg-sky-400/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white',
                )}
              >
                <span>{item === 'zh' ? t.app.langZh : t.app.langEn}</span>
                {active ? <Check className="h-3.5 w-3.5 text-sky-300" /> : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">
          {t.canvasSettings.quickActionsTitle}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" variant="outline" onClick={handleAddWidget} className="justify-start">
            <Plus className="h-3.5 w-3.5 text-sky-300" />
            {t.canvasSettings.addWidgetAction}
          </Button>
          <Button size="sm" variant="outline" onClick={handleAddGroup} className="justify-start">
            <FolderPlus className="h-3.5 w-3.5 text-slate-300" />
            {t.canvasSettings.newGroupAction}
          </Button>
          <Button
            size="sm"
            variant={editMode ? 'default' : 'outline'}
            onClick={handleToggleEdit}
            className="justify-start"
          >
            {editMode ? (
              <Check className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
            )}
            {editMode ? t.canvasSettings.exitEditAction : t.canvasSettings.enterEditAction}
          </Button>
          <Button size="sm" variant="outline" onClick={handleCleanScreen} className="justify-start">
            <EyeOff className="h-3.5 w-3.5 text-slate-300" />
            {t.canvasSettings.cleanScreenAction}
          </Button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">{t.canvasSettings.tipsTitle}</div>
        <ul className="space-y-2 text-[11px] leading-relaxed text-slate-300">
          <li className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-300" />
            <span>{t.canvasSettings.tips.rightClick}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-300" />
            <span>{t.canvasSettings.tips.editDrag}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-300" />
            <span>{t.canvasSettings.tips.sidebarScroll}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-300" />
            <span>{t.canvasSettings.tips.cleanScreen}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
