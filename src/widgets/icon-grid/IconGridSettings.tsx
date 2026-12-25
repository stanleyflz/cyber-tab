import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import type { WidgetConfigPanelProps } from '@/core/registry/types';
import { cn } from '@/lib/utils';
import type { ShortcutShape, ShortcutSize } from '@/widgets/shortcut/schema';
import type { IconGridConfig } from './schema';

export function IconGridSettings({ config, onChange }: WidgetConfigPanelProps<IconGridConfig>) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
        {t.iconGrid.dragHint}
      </div>

      <div className="space-y-2">
        <Label>{t.shortcut.iconSize}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['sm', 'md', 'lg'] as ShortcutSize[]).map((sizeKey) => (
            <button
              key={sizeKey}
              type="button"
              onClick={() => onChange({ ...config, iconSize: sizeKey })}
              className={cn(
                'rounded-lg border px-2 py-1.5 text-xs transition-colors',
                config.iconSize === sizeKey
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              {t.shortcut.sizes[sizeKey]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t.shortcut.iconShape}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['squircle', 'circle', 'tech-cut'] as ShortcutShape[]).map((shapeKey) => (
            <button
              key={shapeKey}
              type="button"
              onClick={() => onChange({ ...config, iconShape: shapeKey })}
              className={cn(
                'rounded-lg border px-2 py-1.5 text-xs transition-colors',
                config.iconShape === shapeKey
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              {t.shortcut.shapes[shapeKey]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>{t.shortcut.iconOpacity}</Label>
          <span className="font-mono text-sky-300">{config.iconOpacity}%</span>
        </div>
        <Slider
          min={20}
          max={100}
          step={2}
          value={[config.iconOpacity]}
          onValueChange={([value]) => onChange({ ...config, iconOpacity: value })}
        />
      </div>

      <div className="space-y-3 border-t border-white/10 pt-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="icon-grid-dock">{t.iconGrid.showDockGlass}</Label>
          <Switch
            id="icon-grid-dock"
            checked={config.showDockGlass}
            onCheckedChange={(checked) => onChange({ ...config, showDockGlass: checked })}
          />
        </div>

        {config.showDockGlass ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.iconGrid.dockOpacity}</Label>
              <span className="font-mono text-sky-300">{config.dockOpacity}%</span>
            </div>
            <Slider
              min={0}
              max={80}
              step={2}
              value={[config.dockOpacity]}
              onValueChange={([value]) => onChange({ ...config, dockOpacity: value })}
            />
          </div>
        ) : null}

        <div className="flex items-center justify-between">
          <Label htmlFor="icon-grid-titles">{t.iconGrid.showTitles}</Label>
          <Switch
            id="icon-grid-titles"
            checked={config.showTitles}
            onCheckedChange={(checked) => onChange({ ...config, showTitles: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="icon-grid-add">{t.iconGrid.showAddButton}</Label>
          <Switch
            id="icon-grid-add"
            checked={config.showAddButton}
            onCheckedChange={(checked) => onChange({ ...config, showAddButton: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="icon-grid-newtab">{t.iconGrid.openInNewTabLabel}</Label>
          <Switch
            id="icon-grid-newtab"
            checked={config.openInNewTab}
            onCheckedChange={(checked) => onChange({ ...config, openInNewTab: checked })}
          />
        </div>
      </div>
    </div>
  );
}
