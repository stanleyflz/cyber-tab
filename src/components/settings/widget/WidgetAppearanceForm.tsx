import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import { ACCENT_PALETTES, cn, getGlassSurfaceStyle } from '@/lib/utils';
import type { AccentColor, GlassMode, WidgetAppearance } from '@/types/schema';

interface WidgetAppearanceFormProps {
  appearance: WidgetAppearance;
  glassMode: GlassMode;
  globalOpacity: number;
  globalBlur: number;
  globalAccent: AccentColor;
  onChange: (next: WidgetAppearance) => void;
}

export function WidgetAppearanceForm({
  appearance,
  glassMode,
  globalOpacity,
  globalBlur,
  globalAccent,
  onChange,
}: WidgetAppearanceFormProps) {
  const { t } = useI18n();
  const inheritOpacity = appearance.opacity === null;
  const inheritBlur = appearance.blurPx === null;
  const displayedOpacity = inheritOpacity ? globalOpacity : (appearance.opacity ?? globalOpacity);
  const displayedBlur = inheritBlur ? globalBlur : (appearance.blurPx ?? globalBlur);

  const previewStyle = getGlassSurfaceStyle(glassMode, displayedOpacity, displayedBlur, {
    showBorder: appearance.showBorder,
  });

  const opacityPresets = [
    { label: `0% ${t.widgetSettings.opacityPresets.transparent}`, value: 0 },
    { label: `28% ${t.widgetSettings.opacityPresets.light}`, value: 28 },
    { label: `52% ${t.widgetSettings.opacityPresets.balanced}`, value: 52 },
    { label: `85% ${t.widgetSettings.opacityPresets.solid}`, value: 85 },
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.34),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(167,139,250,0.3),transparent_55%),#0f172a] p-4">
        <div
          style={{
            backgroundColor: previewStyle.backgroundColor,
            backdropFilter: previewStyle.backdropFilter,
            WebkitBackdropFilter: previewStyle.WebkitBackdropFilter,
            borderColor: previewStyle.borderColor,
            boxShadow: previewStyle.boxShadow,
          }}
          className="rounded-xl border px-4 py-3 text-center transition-all duration-200"
        >
          <span
            className={cn(
              'text-xs font-medium',
              previewStyle.isLight && displayedOpacity >= 20 ? 'text-slate-900' : 'text-slate-100',
            )}
          >
            {t.widgetSettings.previewPrefix} {displayedOpacity}% · {t.widgetSettings.previewBlurSuffix}{' '}
            {displayedBlur}px
          </span>
        </div>
      </div>

      {/* Opacity */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="widget-inherit-opacity">
            {t.widgetSettings.inheritOpacity}（{globalOpacity}%）
          </Label>
          <Switch
            id="widget-inherit-opacity"
            checked={inheritOpacity}
            onCheckedChange={(checked) =>
              onChange({
                ...appearance,
                opacity: checked ? null : globalOpacity,
              })
            }
          />
        </div>

        {!inheritOpacity ? (
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-slate-950/40 p-3">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.widgetSettings.opacityLabel}</Label>
              <span className="font-mono text-sky-300">{displayedOpacity}%</span>
            </div>
            <Slider
              min={0}
              max={100}
              step={1}
              value={[displayedOpacity]}
              onValueChange={([value]) => onChange({ ...appearance, opacity: value })}
            />
            <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-4">
              {opacityPresets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange({ ...appearance, opacity: preset.value })}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[10px] transition-colors',
                    displayedOpacity === preset.value
                      ? 'border-sky-300/60 bg-sky-400/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25',
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Adjustable Blur Slider */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="widget-inherit-blur">
            {t.widgetSettings.inheritBlur}（{globalBlur}px）
          </Label>
          <Switch
            id="widget-inherit-blur"
            checked={inheritBlur}
            onCheckedChange={(checked) =>
              onChange({
                ...appearance,
                blurPx: checked ? null : globalBlur,
              })
            }
          />
        </div>

        {!inheritBlur ? (
          <div className="space-y-2 rounded-xl border border-white/10 bg-slate-950/40 p-3">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.widgetSettings.blurLabel}</Label>
              <span className="font-mono text-sky-300">{displayedBlur}px</span>
            </div>
            <Slider
              min={0}
              max={40}
              step={1}
              value={[displayedBlur]}
              onValueChange={([value]) => onChange({ ...appearance, blurPx: value })}
            />
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="widget-show-border">{t.widgetSettings.showBorder}</Label>
        <Switch
          id="widget-show-border"
          checked={appearance.showBorder}
          onCheckedChange={(checked) => onChange({ ...appearance, showBorder: checked })}
        />
      </div>

      <div className="space-y-2">
        <Label>{t.widgetSettings.accentOverride}</Label>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => onChange({ ...appearance, accentColor: 'inherit' })}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs transition-colors',
              appearance.accentColor === 'inherit'
                ? 'border-sky-300/60 bg-sky-400/20 text-white'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
            )}
          >
            <span className={cn('h-2 w-2 rounded-full', ACCENT_PALETTES[globalAccent].dot)} />
            {t.widgetSettings.inheritCanvas}
          </button>
          {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((colorKey) => {
            const palette = ACCENT_PALETTES[colorKey];
            const active = appearance.accentColor === colorKey;
            return (
              <button
                key={colorKey}
                type="button"
                onClick={() => onChange({ ...appearance, accentColor: colorKey })}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs transition-colors',
                  active
                    ? cn('bg-white/12 text-white', palette.borderActive)
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                )}
              >
                <span className={cn('h-2 w-2 rounded-full', palette.dot)} />
                {t.accents[colorKey]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
