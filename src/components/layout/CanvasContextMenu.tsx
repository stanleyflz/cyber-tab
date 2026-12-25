import {
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  Plus,
  Settings,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';

interface CanvasContextMenuProps {
  children: ReactNode;
}

export function CanvasContextMenu({ children }: CanvasContextMenuProps) {
  const { locale, setLocale, t } = useI18n();
  const editMode = useAppStore((s) => s.editMode);
  const cleanScreen = useAppStore((s) => s.cleanScreen);
  const toggleEditMode = useAppStore((s) => s.toggleEditMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const toggleCleanScreen = useAppStore((s) => s.toggleCleanScreen);
  const setCleanScreen = useAppStore((s) => s.setCleanScreen);
  const openWidgetLibrary = useAppStore((s) => s.openWidgetLibrary);
  const addGroup = useAppStore((s) => s.addGroup);
  const setCanvasSettingsOpen = useAppStore((s) => s.setCanvasSettingsOpen);
  const cycleDailyWallpaper = useAppStore((s) => s.cycleDailyWallpaper);
  const blankPressRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!cleanScreen && !editMode) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (cleanScreen) {
        event.preventDefault();
        setCleanScreen(false);
      } else if (editMode && !document.querySelector('[role="dialog"], [role="menu"]')) {
        event.preventDefault();
        setEditMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cleanScreen, editMode, setCleanScreen, setEditMode]);

  const handleToggleCleanScreen = () => {
    const entering = !cleanScreen;
    toggleCleanScreen();
    if (entering) {
      toast(t.contextMenu.cleanScreenHint);
    }
  };

  const handleAddGroup = () => {
    addGroup(t.contextMenu.newGroupDefault);
    setEditMode(true);
    toast.success(t.contextMenu.newGroupCreated);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          className="relative min-h-screen w-full"
          onPointerDown={(e) => {
            if (!editMode || e.button !== 0) {
              blankPressRef.current = null;
              return;
            }
            const target = e.target as HTMLElement | null;
            if (
              target?.closest(
                '[data-widget-root], [data-group-root], [data-workspace-sidebar], [role="dialog"], [role="menu"], [data-radix-popper-content-wrapper], button, a, input, textarea, select',
              )
            ) {
              blankPressRef.current = null;
              return;
            }
            blankPressRef.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={(e) => {
            if (!editMode || !blankPressRef.current) return;
            const start = blankPressRef.current;
            blankPressRef.current = null;
            const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
            if (dist < 5 && !document.querySelector('[role="dialog"], [role="menu"]')) {
              setEditMode(false);
            }
          }}
          onDoubleClick={(e) => {
            if (cleanScreen && e.target === e.currentTarget) {
              setCleanScreen(false);
            } else if (cleanScreen && (e.target as HTMLElement)?.closest('[data-clean-surface]')) {
              setCleanScreen(false);
            }
          }}
        >
          {children}

          {cleanScreen ? (
            <button
              type="button"
              onClick={() => setCleanScreen(false)}
              title={t.contextMenu.exitCleanScreen}
              aria-label={t.contextMenu.exitCleanScreen}
              className="fixed bottom-5 right-5 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-900/50 text-slate-100 opacity-35 backdrop-blur-xl transition-all hover:bg-slate-900/75 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <Eye className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={() => openWidgetLibrary(null)}>
          <Plus className="h-3.5 w-3.5 text-sky-300" />
          <span>{t.contextMenu.addWidget}</span>
        </ContextMenuItem>

        <ContextMenuItem onClick={handleAddGroup}>
          <FolderPlus className="h-3.5 w-3.5 text-slate-300" />
          <span>{t.contextMenu.newGroup}</span>
        </ContextMenuItem>

        <ContextMenuItem onClick={toggleEditMode}>
          {editMode ? (
            <Check className="h-3.5 w-3.5 text-sky-300" />
          ) : (
            <LayoutGrid className="h-3.5 w-3.5 text-slate-300" />
          )}
          <span>{editMode ? t.contextMenu.finishEdit : t.contextMenu.editCanvas}</span>
        </ContextMenuItem>

        <ContextMenuItem
          onClick={() => {
            cycleDailyWallpaper(1);
            toast.success(t.contextMenu.switchedDailyWallpaper);
          }}
        >
          <ImageIcon className="h-3.5 w-3.5 text-slate-300" />
          <span>{t.contextMenu.nextDailyWallpaper}</span>
        </ContextMenuItem>

        <ContextMenuItem onClick={handleToggleCleanScreen}>
          {cleanScreen ? (
            <Eye className="h-3.5 w-3.5 text-sky-300" />
          ) : (
            <EyeOff className="h-3.5 w-3.5 text-slate-300" />
          )}
          <span>{cleanScreen ? t.contextMenu.exitCleanScreen : t.contextMenu.cleanScreen}</span>
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem
          onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
          className="justify-between"
        >
          <span className="flex items-center gap-2">
            <Languages className="h-3.5 w-3.5 text-slate-300" />
            <span>{t.contextMenu.switchLanguage}</span>
          </span>
          <span className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">
            {locale === 'zh' ? 'EN' : '中'}
          </span>
        </ContextMenuItem>

        <ContextMenuItem onClick={() => setCanvasSettingsOpen(true)}>
          <Settings className="h-3.5 w-3.5 text-slate-300" />
          <span>{t.contextMenu.settings}</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
