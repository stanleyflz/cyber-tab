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
import { cn } from '@/lib/utils';
import type { NewsConfig, NewsSource, NewsThemePreset } from './schema';

export function NewsSettings({ config, onChange }: WidgetConfigPanelProps<NewsConfig>) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t.news.themeLabel}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['cyber-stream', 'compact-dense', 'magazine-cards'] as NewsThemePreset[]).map(
            (presetKey) => {
              const meta = t.news.themes[presetKey];
              const active = config.themePreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onChange({ ...config, themePreset: presetKey })}
                  className={cn(
                    'rounded-xl border p-2 text-left transition-all',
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
        <Label>{t.news.defaultSource}</Label>
        <Select
          value={config.source}
          onValueChange={(value) => onChange({ ...config, source: value as NewsSource })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(['hackernews', 'devto', 'github', 'spaceflight'] as NewsSource[]).map((key) => (
              <SelectItem key={key} value={key}>
                {t.news.sources[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>{t.news.limitLabel}</Label>
          <span className="font-mono text-sky-300">
            {config.limit} {t.news.itemUnit}
          </span>
        </div>
        <Slider
          min={5}
          max={25}
          step={1}
          value={[config.limit]}
          onValueChange={([value]) => onChange({ ...config, limit: value })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>{t.news.intervalLabel}</Label>
          <span className="font-mono text-sky-300">
            {config.refreshIntervalMin} {t.news.minuteUnit}
          </span>
        </div>
        <Slider
          min={5}
          max={120}
          step={5}
          value={[config.refreshIntervalMin]}
          onValueChange={([value]) => onChange({ ...config, refreshIntervalMin: value })}
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <Label htmlFor="news-newtab">{t.news.openInNewTab}</Label>
        <Switch
          id="news-newtab"
          checked={config.openInNewTab}
          onCheckedChange={(checked) => onChange({ ...config, openInNewTab: checked })}
        />
      </div>
    </div>
  );
}
