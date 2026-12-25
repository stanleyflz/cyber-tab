import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';

export function CanvasLayoutSection() {
  const { t } = useI18n();
  const theme = useAppStore((s) => s.theme);
  const widgets = useAppStore((s) => s.widgets);
  const groups = useAppStore((s) => s.groups);
  const desktops = useAppStore((s) => s.desktops);
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);
  const updateTheme = useAppStore((s) => s.updateTheme);

  const handleToggleEditMode = () => {
    if (editMode) {
      setEditMode(false);
    } else {
      setCanvasSettingsOpen(false);
      setEditMode(true);
    }
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center justify-between">
          <div className="grid flex-1 grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] text-slate-400">{t.canvasSettings.widgetCount}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-white">
                {Object.keys(widgets).length}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] text-slate-400">{t.canvasSettings.groupCount}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-white">
                {Object.keys(groups).length}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] text-slate-400">{t.canvasSettings.desktopCount}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-white">
                {desktops.length}
              </div>
            </div>
          </div>
          <Button
            size="icon"
            variant={editMode ? 'default' : 'outline'}
            onClick={handleToggleEditMode}
            title={editMode ? t.canvasSettings.exitEditAction : t.canvasSettings.enterEditForWidget}
            aria-label={
              editMode ? t.canvasSettings.exitEditAction : t.canvasSettings.enterEditForWidget
            }
            className="ml-2.5 shrink-0 rounded-xl"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">
          {t.canvasSettings.gridSectionTitle}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label>{t.canvasSettings.gridColsLabel}</Label>
            <span className="font-mono text-sky-300">
              {theme.gridCols} {t.canvasSettings.colUnit}
            </span>
          </div>
          <Slider
            min={8}
            max={24}
            step={1}
            value={[theme.gridCols]}
            onValueChange={([value]) => updateTheme({ gridCols: value })}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label>{t.canvasSettings.rowHeightLabel}</Label>
            <span className="font-mono text-sky-300">{theme.rowHeight}px</span>
          </div>
          <Slider
            min={48}
            max={120}
            step={4}
            value={[theme.rowHeight]}
            onValueChange={([value]) => updateTheme({ rowHeight: value })}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label>{t.canvasSettings.gapLabel}</Label>
            <span className="font-mono text-sky-300">{theme.gap}px</span>
          </div>
          <Slider
            min={8}
            max={32}
            step={2}
            value={[theme.gap]}
            onValueChange={([value]) => updateTheme({ gap: value })}
          />
        </div>
      </section>
    </div>
  );
}
