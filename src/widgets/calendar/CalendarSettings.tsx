import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { WidgetConfigPanelProps } from '@/core/registry';
import { cn } from '@/lib/utils';
import type { CalendarConfig, CalendarViewMode } from './schema';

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

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{isZh ? '显示模式' : 'Display Mode'}</Label>
        <div className="grid grid-cols-3 gap-2">
          {viewModes.map((item) => {
            const active = config.viewMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange({ ...config, viewMode: item.id })}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                  active
                    ? 'border-sky-300/60 bg-sky-400/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="calendar-monday-switch">
            {isZh ? '每周从周一开始' : 'Start week on Monday'}
          </Label>
          <Switch
            id="calendar-monday-switch"
            checked={config.weekStartsOnMonday}
            onCheckedChange={(checked) => onChange({ ...config, weekStartsOnMonday: checked })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="calendar-weekend-switch">
            {isZh ? '高亮周末日期' : 'Highlight weekends'}
          </Label>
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
