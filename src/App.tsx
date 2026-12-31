import { MotionConfig } from 'framer-motion';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { toast, Toaster, useSonner } from 'sonner';
import { useSWRConfig } from 'swr';
import { CanvasContextMenu } from '@/components/layout/CanvasContextMenu';
import { GridCanvas } from '@/components/layout/GridCanvas';
import { WorkspaceSidebar } from '@/components/layout/sidebar/WorkspaceSidebar';
import { WallpaperLayer } from '@/components/layout/WallpaperLayer';
import { CanvasSettingsDrawer } from '@/components/settings/canvas/CanvasSettingsDrawer';
import { WidgetSettingsModal } from '@/components/settings/widget/WidgetSettingsModal';
import { WidgetLibraryModal } from '@/components/settings/WidgetLibraryModal';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, getModalGlassSurface } from '@/lib/utils';

function RootErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const { t } = useI18n();
  const resetToDefault = useAppStore((s) => s.resetToDefault);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 p-6 text-center text-slate-100">
      <div className="flex items-center gap-2 text-sm font-medium text-rose-300">
        <AlertTriangle className="h-5 w-5" />
        <span>{t.app.recoveryTitle}</span>
      </div>
      <p className="max-w-md text-sm text-slate-300">
        {t.app.recoveryDesc}
        {error instanceof Error ? error.message : t.app.unknownError}
      </p>
      <div className="flex gap-3">
        <Button variant="secondary" onClick={resetErrorBoundary}>
          <RotateCcw className="h-4 w-4" />
          {t.app.tryRecover}
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            resetToDefault();
            resetErrorBoundary();
          }}
        >
          {t.app.resetDefault}
        </Button>
      </div>
    </div>
  );
}

function ThemedToaster() {
  const theme = useAppStore((s) => s.theme);
  const { toasts } = useSonner();

  const surface = getModalGlassSurface(theme.glassMode, theme.cardOpacity, theme.glassBlur);
  const accent = ACCENT_PALETTES[theme.accentColor];
  const isLight = surface.isLight;

  // Click anywhere on a toast (outside interactive buttons/links) to dismiss it immediately.
  useEffect(() => {
    const handleToastClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const toastEl = target?.closest<HTMLElement>('[data-sonner-toast]');
      if (!toastEl) return;
      if (target?.closest('button, a')) return;
      const idxAttr = toastEl.getAttribute('data-index');
      const idx = idxAttr !== null ? Number(idxAttr) : -1;
      const matched = idx >= 0 && idx < toasts.length ? toasts[idx] : undefined;
      if (matched) {
        toast.dismiss(matched.id);
      } else {
        toast.dismiss();
      }
    };
    document.addEventListener('click', handleToastClick);
    return () => document.removeEventListener('click', handleToastClick);
  }, [toasts]);

  return (
    <Toaster
      theme={isLight ? 'light' : 'dark'}
      position="top-right"
      offset={16}
      toastOptions={{
        style: {
          backgroundColor: surface.backgroundColor,
          backgroundImage: `radial-gradient(ellipse 90% 80% at 0% 0%, ${accent.hex}${isLight ? '22' : '26'}, transparent 70%)`,
          borderColor: surface.borderColor,
          backdropFilter: surface.backdropFilter,
          WebkitBackdropFilter: surface.WebkitBackdropFilter,
          boxShadow: surface.boxShadow,
          color: isLight ? '#0f172a' : '#f1f5f9',
        },
        className: '!border !font-sans !text-xs !rounded-xl !cursor-pointer select-none',
      }}
    />
  );
}

export function App() {
  const { locale, t } = useI18n();
  const glassMode = useAppStore((s) => s.theme.glassMode);
  const { mutate } = useSWRConfig();

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title = t.app.title;
  }, [locale, t.app.title]);

  useEffect(() => {
    document.documentElement.dataset.glassMode = glassMode;
  }, [glassMode]);

  // Soft hot-reload on Cmd/Ctrl+R or F5 (keep Shift+Reload as browser hard refresh):
  // keeps wallpaper, sidebar, and mounted desktop icon DOM completely steady while revalidating live data.
  useEffect(() => {
    const handleSoftRefresh = (event: KeyboardEvent) => {
      if (event.shiftKey || event.altKey) return;
      const isF5 = event.key === 'F5';
      const isModR = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'r';
      if (!isF5 && !isModR) return;
      event.preventDefault();
      void mutate(() => true);
      window.dispatchEvent(new CustomEvent('cybertab:soft-refresh'));
    };
    window.addEventListener('keydown', handleSoftRefresh);
    return () => window.removeEventListener('keydown', handleSoftRefresh);
  }, [mutate]);

  return (
    <ErrorBoundary FallbackComponent={RootErrorFallback}>
      <MotionConfig reducedMotion="user">
        <div data-glass-mode={glassMode} className="relative min-h-screen w-full text-slate-100">
          <CanvasContextMenu>
            <WallpaperLayer />
            <WorkspaceSidebar />
            <GridCanvas />
          </CanvasContextMenu>
          <WidgetLibraryModal />
          <WidgetSettingsModal />
          <CanvasSettingsDrawer />
          <ThemedToaster />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
