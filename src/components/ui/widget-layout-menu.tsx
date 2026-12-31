import { LayoutGrid } from 'lucide-react';
import type { WidgetSize } from '@/core/registry/types';
import { cn } from '@/lib/utils';

export const WIDGET_LAYOUT_PRESETS = [
  { w: 1, h: 1 },
  { w: 2, h: 1 },
  { w: 1, h: 2 },
  { w: 2, h: 2 },
  { w: 4, h: 2 },
] as const;

interface WidgetLayoutMenuSectionProps {
  label: string;
  gridSize: WidgetSize;
  onSelectLayout: (w: number, h: number) => void;
}

/**
 * Screenshot-inspired compact size selector embedded inside icon/folder right-click menus.
 */
export function WidgetLayoutMenuSection({
  label,
  gridSize,
  onSelectLayout,
}: WidgetLayoutMenuSectionProps) {
  return (
    <div
      className="space-y-2 px-2 py-2"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
        <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
        <span>{label}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {WIDGET_LAYOUT_PRESETS.map((preset) => {
          const active = gridSize.w === preset.w && gridSize.h === preset.h;
          return (
            <button
              key={`${preset.w}x${preset.h}`}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelectLayout(preset.w, preset.h);
              }}
              className={cn(
                'rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60',
                active
                  ? 'bg-white/25 text-white ring-1 ring-white/30'
                  : 'bg-white/[0.08] text-slate-300 hover:bg-white/16 hover:text-white',
              )}
            >
              {preset.w}x{preset.h}
            </button>
          );
        })}
      </div>
    </div>
  );
}
