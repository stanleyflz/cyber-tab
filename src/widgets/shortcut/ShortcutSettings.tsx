import { CheckCircle2, Type } from 'lucide-react';
import { useState } from 'react';
import { SiteLogo } from '@/components/shared/SiteLogo';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import type { WidgetConfigPanelProps } from '@/core/registry/types';
import { extractHostname } from '@/lib/logoResolver';
import { cn } from '@/lib/utils';
import {
  SHORTCUT_COLOR_PRESETS,
  SHORTCUT_TEXT_COLOR_PRESETS,
  type ShortcutConfig,
  type ShortcutIconMode,
  type ShortcutShape,
  type ShortcutSize,
  type ShortcutThemePreset,
} from './schema';

export function ShortcutSettings({ config, onChange }: WidgetConfigPanelProps<ShortcutConfig>) {
  const { t } = useI18n();
  const [logoStatus, setLogoStatus] = useState<'logo' | 'monogram'>('monogram');

  const handleUrlChange = (nextUrl: string) => {
    const patch: Partial<ShortcutConfig> = { url: nextUrl };
    if (!config.name.trim()) {
      const host = extractHostname(nextUrl);
      if (host) {
        patch.name = host.split('.')[0];
      }
    }
    onChange({ ...config, ...patch });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-950/50 p-4">
        <div className="flex flex-col items-center gap-1.5">
          <SiteLogo
            name={config.name}
            url={config.url}
            iconMode={config.iconMode}
            customIconUrl={config.customIconUrl}
            iconText={config.iconText}
            textColor={config.textColor}
            bgColor={config.bgColor}
            iconOpacity={config.iconOpacity}
            tintLogoBackground={config.tintLogoBackground}
            iconShape={config.iconShape}
            size={config.iconSize}
            neonGlow={config.themePreset === 'neon-emblem'}
            onStatusChange={setLogoStatus}
          />
          {config.showTitle ? (
            <span className="max-w-[84px] truncate text-[11px] font-medium text-slate-100">
              {config.name || t.shortcut.unnamed}
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="truncate text-sm font-semibold text-slate-100">
            {config.name || t.shortcut.unnamed}
          </div>
          <div className="truncate font-mono text-[11px] text-slate-400">
            {extractHostname(config.url) || t.shortcut.invalidUrl}
          </div>
          <Badge variant={logoStatus === 'logo' ? 'default' : 'secondary'}>
            {logoStatus === 'logo' ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                {t.shortcut.logoFound}
              </>
            ) : (
              <>
                <Type className="h-3 w-3" />
                {t.shortcut.monogramFallback}
              </>
            )}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="shortcut-name">{t.shortcut.siteName}</Label>
          <Input
            id="shortcut-name"
            value={config.name}
            maxLength={32}
            onChange={(e) => onChange({ ...config, name: e.target.value })}
            placeholder={t.shortcut.siteNamePlaceholder}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="shortcut-url">{t.shortcut.targetUrl}</Label>
          <Input
            id="shortcut-url"
            value={config.url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://github.com"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>{t.shortcut.iconSource}</Label>
        <Select
          value={config.iconMode}
          onValueChange={(value) => onChange({ ...config, iconMode: value as ShortcutIconMode })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">{t.shortcut.iconModes.auto}</SelectItem>
            <SelectItem value="custom-url">{t.shortcut.iconModes['custom-url']}</SelectItem>
            <SelectItem value="monogram">{t.shortcut.iconModes.monogram}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {config.iconMode === 'custom-url' ? (
        <div className="space-y-1.5">
          <Label htmlFor="shortcut-custom-icon">{t.shortcut.customIconUrl}</Label>
          <Input
            id="shortcut-custom-icon"
            value={config.customIconUrl}
            onChange={(e) => onChange({ ...config, customIconUrl: e.target.value })}
            placeholder="https://example.com/logo.png"
          />
        </div>
      ) : null}

      {config.iconMode === 'monogram' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="shortcut-icon-text">{t.shortcut.iconTextLabel}</Label>
            <Input
              id="shortcut-icon-text"
              value={config.iconText}
              maxLength={6}
              onChange={(e) => onChange({ ...config, iconText: e.target.value })}
              placeholder={t.shortcut.iconTextPlaceholder}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>{t.shortcut.textColorLabel}</Label>
              <span className="font-mono text-[11px] uppercase text-slate-400">
                {config.textColor}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {SHORTCUT_TEXT_COLOR_PRESETS.map((preset) => {
                const active = config.textColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    aria-label={preset.hex}
                    onClick={() => onChange({ ...config, textColor: preset.hex })}
                    style={{ backgroundColor: preset.hex }}
                    className={cn(
                      'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                      active ? 'scale-110 border-sky-400 shadow' : 'border-white/25',
                    )}
                  />
                );
              })}
              <input
                type="color"
                value={config.textColor}
                onChange={(e) => onChange({ ...config, textColor: e.target.value })}
                aria-label={t.shortcut.textColorLabel}
                className="h-6 w-8 cursor-pointer rounded border border-white/20 bg-transparent"
              />
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{t.shortcut.iconColor}</Label>
          <span className="font-mono text-[11px] uppercase text-slate-400">{config.bgColor}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SHORTCUT_COLOR_PRESETS.map((preset) => {
            const active = config.bgColor.toLowerCase() === preset.hex.toLowerCase();
            const colorLabel = t.iconGrid.colors[preset.key];
            return (
              <button
                key={preset.hex}
                type="button"
                title={colorLabel}
                aria-label={colorLabel}
                onClick={() => onChange({ ...config, bgColor: preset.hex })}
                style={{ backgroundColor: preset.hex }}
                className={cn(
                  'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110',
                  active ? 'scale-110 border-white shadow-lg' : 'border-transparent',
                )}
              />
            );
          })}
          <input
            type="color"
            value={config.bgColor}
            onChange={(e) => onChange({ ...config, bgColor: e.target.value })}
            aria-label={t.shortcut.customColorAria}
            className="h-7 w-9 cursor-pointer rounded-md border border-white/20 bg-transparent"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{t.shortcut.iconSize}</Label>
          <div className="grid grid-cols-3 gap-1.5">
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
        <Label>{t.shortcut.styleLabel}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['glass-tile', 'neon-emblem', 'compact-pill'] as ShortcutThemePreset[]).map(
            (themeKey) => {
              const meta = t.shortcut.themes[themeKey];
              const active = config.themePreset === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => onChange({ ...config, themePreset: themeKey })}
                  className={cn(
                    'rounded-lg border p-2 text-left transition-colors',
                    active
                      ? 'border-sky-300/60 bg-sky-400/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                  )}
                >
                  <div className="text-xs font-medium">{meta.label}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{meta.desc}</div>
                </button>
              );
            },
          )}
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="shortcut-tint-logo">{t.shortcut.tintLogoBg}</Label>
          <Switch
            id="shortcut-tint-logo"
            checked={config.tintLogoBackground}
            onCheckedChange={(checked) => onChange({ ...config, tintLogoBackground: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="shortcut-show-title">{t.shortcut.showTitle}</Label>
          <Switch
            id="shortcut-show-title"
            checked={config.showTitle}
            onCheckedChange={(checked) => onChange({ ...config, showTitle: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="shortcut-newtab">{t.shortcut.openInNewTab}</Label>
          <Switch
            id="shortcut-newtab"
            checked={config.openInNewTab}
            onCheckedChange={(checked) => onChange({ ...config, openInNewTab: checked })}
          />
        </div>
      </div>
    </div>
  );
}
