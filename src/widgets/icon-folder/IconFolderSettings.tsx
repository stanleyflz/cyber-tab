import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { WidgetConfigPanelProps } from '@/core/registry';
import { cn } from '@/lib/utils';
import type { ShortcutShape } from '@/widgets/shortcut/schema';
import type { IconFolderConfig } from './schema';

export function IconFolderSettings({
  config,
  locale,
  onChange,
}: WidgetConfigPanelProps<IconFolderConfig>) {
  const isZh = locale === 'zh';

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="icon-folder-title">{isZh ? '集合名称' : 'Folder Name'}</Label>
        <Input
          id="icon-folder-title"
          value={config.title}
          maxLength={24}
          onChange={(e) => onChange({ ...config, title: e.target.value })}
          placeholder={isZh ? '例如：常用集合' : 'e.g. Favorites'}
        />
      </div>

      <div className="space-y-2">
        <Label>{isZh ? '内部图标形状' : 'Icon Shape'}</Label>
        <div className="grid grid-cols-3 gap-2">
          {(['squircle', 'circle', 'tech-cut'] as ShortcutShape[]).map((shape) => {
            const active = config.iconShape === shape;
            const label =
              shape === 'squircle'
                ? isZh
                  ? '圆角方形'
                  : 'Squircle'
                : shape === 'circle'
                  ? isZh
                    ? '圆形'
                    : 'Circle'
                  : isZh
                    ? '切角方框'
                    : 'Beveled';
            return (
              <button
                key={shape}
                type="button"
                onClick={() => onChange({ ...config, iconShape: shape })}
                className={cn(
                  'rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'border-sky-300/60 bg-sky-400/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>{isZh ? '图标不透明度' : 'Icon Opacity'}</Label>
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

      <div className="flex items-center justify-between">
        <Label htmlFor="icon-folder-show-title">{isZh ? '显示名称标签' : 'Show Label'}</Label>
        <Switch
          id="icon-folder-show-title"
          checked={config.showTitle}
          onCheckedChange={(checked) => onChange({ ...config, showTitle: checked })}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="icon-folder-new-tab">
          {isZh ? '点击图标时在新标签页打开' : 'Open Icons in New Tab'}
        </Label>
        <Switch
          id="icon-folder-new-tab"
          checked={config.openInNewTab}
          onCheckedChange={(checked) => onChange({ ...config, openInNewTab: checked })}
        />
      </div>
    </div>
  );
}
