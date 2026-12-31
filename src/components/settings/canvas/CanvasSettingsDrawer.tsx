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
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, cn } from '@/lib/utils';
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
  const theme = useAppStore((s) => s.theme);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('theme');

  const isLight = theme.glassMode === 'light-frost';
  const accent = ACCENT_PALETTES[theme.accentColor];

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
        className="max-w-[680px] overflow-hidden p-0"
      >
        <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden sm:flex-row">
          {/* Category Navigation Rail (horizontal strip on mobile, left rail on desktop) */}
          <aside
            className={cn(
              'flex w-full shrink-0 flex-col border-b sm:w-[172px] sm:border-b-0 sm:border-r',
              isLight
                ? 'border-slate-900/10 bg-slate-900/[0.04]'
                : 'border-white/10 bg-slate-950/40',
            )}
          >
            <div
              className={cn(
                'flex items-center gap-2 border-b px-4 py-3.5 pr-12 sm:py-4 sm:pr-4',
                isLight ? 'border-slate-900/10' : 'border-white/10',
              )}
            >
              <img
                src="./icons/icon-32.png"
                alt="CyberTab"
                draggable={false}
                className="h-5 w-5 shrink-0 select-none object-contain"
              />
              <span className={cn('text-sm font-semibold', isLight ? 'text-slate-900' : 'text-white')}>
                {t.canvasSettings.title}
              </span>
            </div>

            <nav className="scrollbar-none flex flex-row gap-1 overflow-x-auto p-2 sm:flex-1 sm:flex-col sm:space-y-1 sm:gap-0 sm:overflow-y-auto sm:p-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={cn(
                      'relative flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 sm:w-full sm:gap-2.5',
                      accent.ring,
                      active
                        ? isLight
                          ? cn(accent.lightBgSoft, accent.lightText)
                          : cn(accent.bgSoft, 'text-white')
                        : isLight
                          ? 'text-slate-600 hover:bg-slate-900/[0.06] hover:text-slate-900'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute bottom-0 left-1/2 hidden h-1 w-4 -translate-x-1/2 rounded-full sm:bottom-auto sm:left-1 sm:top-1/2 sm:block sm:h-4 sm:w-1 sm:-translate-x-0 sm:-translate-y-1/2',
                          accent.dot,
                        )}
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active
                          ? isLight
                            ? accent.lightText
                            : accent.text
                          : isLight
                            ? 'text-slate-500'
                            : 'text-slate-400',
                      )}
                    />
                    <span className="whitespace-nowrap sm:truncate">
                      {t.canvasSettings.nav[item.id]}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Content Pane */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <div
              className={cn(
                'hidden items-center border-b px-6 py-4 pr-12 sm:flex',
                isLight ? 'border-slate-900/10' : 'border-white/10',
              )}
            >
              <SheetTitle className={cn('text-base', isLight && 'text-slate-900')}>
                {t.canvasSettings.nav[activeSection]}
              </SheetTitle>
            </div>

            <ScrollArea key={activeSection} className="min-h-0 flex-1">
              <div className="pb-safe px-4 py-4 sm:px-6 sm:py-5">{renderSection()}</div>
            </ScrollArea>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
