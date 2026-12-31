import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import type { WidgetConfigPanelProps } from '@/core/registry/types';
import { cn } from '@/lib/utils';
import { CLOCK_TIMEZONES, type ClockConfig, type ClockThemePreset } from './schema';

export function ClockSettings({ config, onChange }: WidgetConfigPanelProps<ClockConfig>) {
  const { t } = useI18n();
  const tzLabels = t.clock.timezones as Record<string, string>;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t.clock.themeLabel}</Label>
        <div className="grid grid-cols-2 gap-2">
          {(['minimal-glass', 'cyber-neon', 'flip-matrix', 'terminal-hud', 'analog-dial', 'bold-digital'] as ClockThemePreset[]).map(
            (presetKey) => {
              const meta = t.clock.themes[presetKey];
              const active = config.themePreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onChange({ ...config, themePreset: presetKey })}
                  className={cn(
                    'rounded-xl border p-2.5 text-left transition-all',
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

      <div className="space-y-1.5">
        <Label htmlFor="clock-label">{t.clock.badgeLabel}</Label>
        <Input
          id="clock-label"
          value={config.label}
          maxLength={32}
          onChange={(e) => onChange({ ...config, label: e.target.value })}
          placeholder={t.clock.badgePlaceholder}
        />
      </div>

      <div className="space-y-1.5">
        <Label>{t.clock.timezoneLabel}</Label>
        <Select
          value={config.timezone}
          onValueChange={(value) => onChange({ ...config, timezone: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CLOCK_TIMEZONES.map((tz) => (
              <SelectItem key={tz.value} value={tz.value}>
                {tzLabels[tz.value] ?? tz.value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="clock-24h">{t.clock.use24Hour}</Label>
          <Switch
            id="clock-24h"
            checked={config.use24Hour}
            onCheckedChange={(checked) => onChange({ ...config, use24Hour: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="clock-seconds">{t.clock.showSeconds}</Label>
          <Switch
            id="clock-seconds"
            checked={config.showSeconds}
            onCheckedChange={(checked) => onChange({ ...config, showSeconds: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="clock-date">{t.clock.showDate}</Label>
          <Switch
            id="clock-date"
            checked={config.showDate}
            onCheckedChange={(checked) => onChange({ ...config, showDate: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="clock-progress">{t.clock.showDayProgress}</Label>
          <Switch
            id="clock-progress"
            checked={config.showDayProgress}
            onCheckedChange={(checked) => onChange({ ...config, showDayProgress: checked })}
          />
        </div>
      </div>
    </div>
  );
}
