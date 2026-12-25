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
import { BUILTIN_ENGINES, type SearchConfig, type SearchThemePreset } from './schema';

export function SearchSettings({ config, onChange }: WidgetConfigPanelProps<SearchConfig>) {
  const { t } = useI18n();
  const engineLabels = t.search.engineNames as Record<string, string>;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t.search.themeLabel}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['minimal-pill', 'cyber-bar', 'terminal-prompt'] as SearchThemePreset[]).map(
            (presetKey) => {
              const meta = t.search.themes[presetKey];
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
        <Label>{t.search.defaultEngine}</Label>
        <Select
          value={config.defaultEngineId}
          onValueChange={(value) => onChange({ ...config, defaultEngineId: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BUILTIN_ENGINES.map((engine) => (
              <SelectItem key={engine.id} value={engine.id}>
                {engineLabels[engine.id] ?? engine.name}
              </SelectItem>
            ))}
            {config.customEngineUrl.includes('{q}') ? (
              <SelectItem value="custom">
                {config.customEngineName || t.search.customEngineDefault}
              </SelectItem>
            ) : null}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="custom-engine-name">{t.search.customEngineName}</Label>
        <Input
          id="custom-engine-name"
          value={config.customEngineName}
          onChange={(e) => onChange({ ...config, customEngineName: e.target.value })}
          placeholder={t.search.customEngineNamePlaceholder}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="custom-engine-url">{t.search.customEngineUrl}</Label>
        <Input
          id="custom-engine-url"
          value={config.customEngineUrl}
          onChange={(e) => onChange({ ...config, customEngineUrl: e.target.value })}
          placeholder="https://example.com/search?q={q}"
        />
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="search-newtab">{t.search.openInNewTab}</Label>
          <Switch
            id="search-newtab"
            checked={config.openInNewTab}
            onCheckedChange={(checked) => onChange({ ...config, openInNewTab: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="search-pills">{t.search.showQuickPills}</Label>
          <Switch
            id="search-pills"
            checked={config.showQuickPills}
            onCheckedChange={(checked) => onChange({ ...config, showQuickPills: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="search-recent">{t.search.saveRecent}</Label>
          <Switch
            id="search-recent"
            checked={config.saveRecentSearches}
            onCheckedChange={(checked) => onChange({ ...config, saveRecentSearches: checked })}
          />
        </div>
      </div>
    </div>
  );
}
