import { ArrowLeftRight, Check, EyeOff, FolderPlus, Languages, LayoutGrid, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';

export function CanvasGeneralSection() {
  const { locale, setLocale, t } = useI18n();
  const theme = useAppStore((s) => s.theme);
  const updateTheme = useAppStore((s) => s.updateTheme);
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const setCleanScreen = useAppStore((s) => s.setCleanScreen);
  const openWidgetLibrary = useAppStore((s) => s.openWidgetLibrary);
  const addGroup = useAppStore((s) => s.addGroup);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);

  const swipeSwitchEnabled = theme.swipeSwitchDesktop ?? true;

  const handleToggleEdit = () => {
    setEditMode(!editMode);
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
        <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
          <Languages className="h-4 w-4 text-sky-300" />
          <span>{t.canvasSettings.languageCardTitle}</span>
        </div>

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

      <section className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
          <ArrowLeftRight className="h-4 w-4 text-sky-300" />
          <span>{t.canvasSettings.desktopSwitchCardTitle}</span>
        </div>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div className="space-y-0.5">
            <Label htmlFor="swipe-switch-desktop-switch">
              {t.canvasSettings.swipeSwitchDesktopLabel}
            </Label>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {t.canvasSettings.swipeSwitchDesktopHint}
            </p>
          </div>
          <Switch
            id="swipe-switch-desktop-switch"
            checked={swipeSwitchEnabled}
            onCheckedChange={(checked) => updateTheme({ swipeSwitchDesktop: checked })}
          />
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">
          {t.canvasSettings.quickActionsTitle}
        </div>
        <div className="grid grid-cols-4 gap-2">
          <Button
            size="icon"
            variant="outline"
            onClick={handleAddWidget}
            title={t.canvasSettings.addWidgetAction}
            aria-label={t.canvasSettings.addWidgetAction}
            className="h-10 w-full rounded-xl"
          >
            <Plus className="h-4 w-4 text-sky-300" />
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={handleAddGroup}
            title={t.canvasSettings.newGroupAction}
            aria-label={t.canvasSettings.newGroupAction}
            className="h-10 w-full rounded-xl"
          >
            <FolderPlus className="h-4 w-4 text-slate-300" />
          </Button>
          <Button
            size="icon"
            variant={editMode ? 'default' : 'outline'}
            onClick={handleToggleEdit}
            title={editMode ? t.canvasSettings.exitEditAction : t.canvasSettings.enterEditAction}
            aria-label={
              editMode ? t.canvasSettings.exitEditAction : t.canvasSettings.enterEditAction
            }
            className="h-10 w-full rounded-xl"
          >
            {editMode ? (
              <Check className="h-4 w-4 text-sky-300" />
            ) : (
              <LayoutGrid className="h-4 w-4 text-slate-300" />
            )}
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={handleCleanScreen}
            title={t.canvasSettings.cleanScreenAction}
            aria-label={t.canvasSettings.cleanScreenAction}
            className="h-10 w-full rounded-xl"
          >
            <EyeOff className="h-4 w-4 text-slate-300" />
          </Button>
        </div>
      </section>
    </div>
  );
}
