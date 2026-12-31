import { Layers, ShieldCheck } from 'lucide-react';
import { widgetRegistry } from '@/core/registry/widgetRegistry';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';

export function CanvasAboutSection() {
  const { t } = useI18n();
  const desktops = useAppStore((s) => s.desktops);
  const pluginCount = widgetRegistry.getAll().length;

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/35 bg-sky-400/15">
            <img
              src="./icons/icon-128.png"
              alt="CyberTab"
              draggable={false}
              className="h-7 w-7 select-none object-contain"
            />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">
              {t.canvasSettings.aboutAppName}
            </div>
            <div className="text-xs text-slate-400">
              {t.canvasSettings.aboutVersionLabel}: <span className="font-mono text-slate-200">0.1.2</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="text-[11px] text-slate-400">{t.canvasSettings.aboutPluginsLabel}</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white">{pluginCount}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="text-[11px] text-slate-400">{t.canvasSettings.aboutDesktopsLabel}</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white">
              {desktops.length}
            </div>
          </div>
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-100">
            {t.canvasSettings.aboutPrivacyTitle}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            {t.canvasSettings.aboutPrivacyDesc}
          </p>
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/15 text-sky-300">
          <Layers className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-100">
            {t.canvasSettings.aboutArchTitle}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            {t.canvasSettings.aboutArchDesc}
          </p>
        </div>
      </section>
    </div>
  );
}
