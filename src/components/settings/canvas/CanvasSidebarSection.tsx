import {
  clampSidebarSize,
  getMaxSidebarPx,
  MIN_SIDEBAR_PX,
  resolveSidebarConfig,
  useViewportSize,
} from '@/components/layout/sidebar/sidebarMetrics';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import type { SidebarPosition } from '@/types/schema';

export function CanvasSidebarSection() {
  const { t } = useI18n();
  const vp = useViewportSize();
  const theme = useAppStore((s) => s.theme);
  const updateSidebar = useAppStore((s) => s.updateSidebar);

  const sidebar = resolveSidebarConfig(theme.sidebar);
  const isHorizontal = sidebar.position === 'top' || sidebar.position === 'bottom';
  const maxPx = getMaxSidebarPx(sidebar.position, vp.width, vp.height);
  const currentPx = clampSidebarSize(sidebar.widthPx, sidebar.position, vp.width, vp.height);

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="space-y-2">
          <Label>{t.canvasSettings.sidebarPositionLabel}</Label>
          <div className="grid grid-cols-4 gap-2">
            {(['left', 'right', 'top', 'bottom'] as SidebarPosition[]).map((pos) => {
              const active = sidebar.position === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateSidebar({ position: pos })}
                  className={cn(
                    'rounded-xl border px-2 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'border-sky-300/60 bg-sky-400/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white',
                  )}
                >
                  {t.canvasSettings.sidebarPositions[pos]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3.5">
          <Label htmlFor="sidebar-default-expanded">
            {t.canvasSettings.sidebarDefaultExpanded}
          </Label>
          <Switch
            id="sidebar-default-expanded"
            checked={sidebar.defaultExpanded}
            onCheckedChange={(checked) => updateSidebar({ defaultExpanded: checked })}
          />
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center justify-between text-xs">
          <Label>
            {isHorizontal
              ? t.canvasSettings.sidebarSizeHeightLabel
              : t.canvasSettings.sidebarSizeLabel}
          </Label>
          <span className="font-mono text-sky-300">{currentPx}px</span>
        </div>

        <Slider
          min={MIN_SIDEBAR_PX}
          max={maxPx}
          step={2}
          value={[currentPx]}
          onValueChange={([value]) => updateSidebar({ widthPx: value })}
        />

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {t.canvasSettings.sidebarSizeBoundsPrefix}: {MIN_SIDEBAR_PX}px – {maxPx}px
          </span>
        </div>

        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] leading-relaxed text-slate-300">
          {t.canvasSettings.sidebarWidthHint}
        </p>
      </section>
    </div>
  );
}
