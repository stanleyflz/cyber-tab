import {
  Cloud,
  Info,
  LayoutGrid,
  Palette,
  PanelLeft,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { type ComponentType, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { cn } from '@/lib/utils';
import { CanvasAboutSection } from './CanvasAboutSection';
import { CanvasBackupSection } from './CanvasBackupSection';
import { CanvasGeneralSection } from './CanvasGeneralSection';
import { CanvasLayoutSection } from './CanvasLayoutSection';
import { CanvasResetSection } from './CanvasResetSection';
import { CanvasSidebarSection } from './CanvasSidebarSection';
import { CanvasThemeWallpaperSection } from './CanvasThemeWallpaperSection';

type SettingsSectionId = 'theme' | 'layout' | 'sidebar' | 'general' | 'backup' | 'reset' | 'about';

interface NavItemDef {
  id: SettingsSectionId;
  icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'theme', icon: Palette },
  { id: 'layout', icon: LayoutGrid },
  { id: 'sidebar', icon: PanelLeft },
  { id: 'general', icon: SlidersHorizontal },
  { id: 'backup', icon: Cloud },
  { id: 'reset', icon: RotateCcw },
  { id: 'about', icon: Info },
];

export function CanvasSettingsDrawer() {
  const { t } = useI18n();
  const open = useAppStore((s) => s.canvasSettingsOpen);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('theme');

  const renderSection = () => {
    switch (activeSection) {
      case 'theme':
        return <CanvasThemeWallpaperSection />;
      case 'layout':
        return <CanvasLayoutSection />;
      case 'sidebar':
        return <CanvasSidebarSection />;
      case 'general':
        return <CanvasGeneralSection />;
      case 'backup':
        return <CanvasBackupSection drawerOpen={open} />;
      case 'reset':
        return (
          <CanvasResetSection
            drawerOpen={open}
            onGoToBackup={() => setActiveSection('backup')}
          />
        );
      case 'about':
        return <CanvasAboutSection />;
    }
  };

  return (
    <Sheet open={open} onOpenChange={setCanvasSettingsOpen}>
      <SheetContent
        closeLabel={t.canvasSettings.closeDrawer}
        className="max-w-[680px] overflow-hidden bg-slate-950/88 p-0 backdrop-blur-2xl"
      >
        <div className="flex h-full min-h-0 flex-row">
          {/* Left Category Navigation Rail */}
          <aside className="flex w-[152px] shrink-0 flex-col border-r border-white/10 bg-slate-950/65 sm:w-[172px]">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4">
              <span className="text-sm font-semibold text-white">{t.canvasSettings.title}</span>
              <Badge variant="default" className="text-[10px]">
                {t.canvasSettings.badge}
              </Badge>
            </div>

            <nav className="scrollbar-none flex-1 space-y-1 overflow-y-auto p-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={cn(
                      'relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60',
                      active
                        ? 'bg-sky-400/15 text-sky-100'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute left-1 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-sky-400"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-sky-300' : 'text-slate-400',
                      )}
                    />
                    <span className="truncate">{t.canvasSettings.nav[item.id]}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex min-w-0 flex-1 flex-col bg-slate-900/35">
            <div className="flex flex-col space-y-1 border-b border-white/10 px-6 py-4 pr-12">
              <SheetTitle className="text-base">{t.canvasSettings.nav[activeSection]}</SheetTitle>
              <SheetDescription>{t.canvasSettings.sectionDesc[activeSection]}</SheetDescription>
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="px-6 py-5">{renderSection()}</div>
            </ScrollArea>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
