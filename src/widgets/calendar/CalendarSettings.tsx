import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { WidgetConfigPanelProps } from '@/core/registry';
import { cn } from '@/lib/utils';
import type {
  CalendarConfig,
  CalendarThemePreset,
  CalendarViewMode,
} from './schema';

export function CalendarSettings({
  config,
  locale,
  onChange,
}: WidgetConfigPanelProps<CalendarConfig>) {
  const isZh = locale === 'zh';
  const viewModes: Array<{ id: CalendarViewMode; label: string }> = [
    { id: 'auto', label: isZh ? '按尺寸自适应' : 'Auto by size' },
    { id: 'month', label: isZh ? '完整月历' : 'Month grid' },
    { id: 'today', label: isZh ? '今日日历牌' : 'Today card' },
  ];
  const themes: Array<{ id: CalendarThemePreset; label: string; desc: string }> = [
    { id: 'clean-grid', label: isZh ? '清晰网格' : 'Clean Grid', desc: isZh ? '现代简洁月历' : 'Modern, readable month grid' },
    { id: 'paper-calendar', label: isZh ? '传统日历牌' : 'Paper Calendar', desc: isZh ? '纸张层次与民俗标记' : 'Paper-like traditional details' },
    { id: 'compact-ink', label: isZh ? '紧凑沉浸' : 'Compact Ink', desc: isZh ? '高密排版与极简线条' : 'Dense layout and minimal lines' },
  ];
  const informationSwitches = [
    { key: 'showLunar', label: isZh ? '显示农历日期' : 'Show lunar dates' },
    { key: 'showTraditionalFestivals', label: isZh ? '显示传统节日' : 'Show traditional festivals' },
    { key: 'showSolarTerms', label: isZh ? '显示二十四节气' : 'Show solar terms' },
    { key: 'showHolidays', label: isZh ? '显示法定假日与调休' : 'Show public holidays and adjusted workdays' },
    { key: 'showAlmanac', label: isZh ? '详情显示黄历宜忌' : 'Show almanac references in details' },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{isZh ? '日历样式' : 'Calendar Style'}</Label>
        <div className="grid grid-cols-3 gap-2">
          {themes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              aria-pressed={config.themePreset === theme.id}
              onClick={() => onChange({ ...config, themePreset: theme.id })}
              className={cn(
                'rounded-xl border p-2.5 text-left transition-colors',
                config.themePreset === theme.id
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              <div className="text-xs font-medium">{theme.label}</div>
              <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{theme.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '显示模式' : 'Display Mode'}</Label>
        <div className="grid grid-cols-3 gap-2">
          {viewModes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={config.viewMode === item.id}
              onClick={() => onChange({ ...config, viewMode: item.id })}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                config.viewMode === item.id
                  ? 'border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 pt-1">
        {informationSwitches.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3">
            <Label htmlFor={`calendar-${item.key}`} className="text-left">{item.label}</Label>
            <Switch
              id={`calendar-${item.key}`}
              checked={config[item.key]}
              onCheckedChange={(checked) => onChange({ ...config, [item.key]: checked })}
            />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <Label htmlFor="calendar-monday-switch">{isZh ? '每周从周一开始' : 'Start week on Monday'}</Label>
          <Switch
            id="calendar-monday-switch"
            checked={config.weekStartsOnMonday}
            onCheckedChange={(checked) => onChange({ ...config, weekStartsOnMonday: checked })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="calendar-weekend-switch">{isZh ? '高亮周末日期' : 'Highlight weekends'}</Label>
          <Switch
            id="calendar-weekend-switch"
            checked={config.highlightWeekends}
            onCheckedChange={(checked) => onChange({ ...config, highlightWeekends: checked })}
          />
        </div>
      </div>
    </div>
  );
}
