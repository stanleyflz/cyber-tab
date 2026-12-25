import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { Toaster } from 'sonner';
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

export function App() {
  const { locale, t } = useI18n();
  const glassMode = useAppStore((s) => s.theme.glassMode);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title = t.app.title;
  }, [locale, t.app.title]);

  return (
    <ErrorBoundary FallbackComponent={RootErrorFallback}>
      <div data-glass-mode={glassMode} className="relative min-h-screen w-full text-slate-100">
        <CanvasContextMenu>
          <WallpaperLayer />
          <WorkspaceSidebar />
          <GridCanvas />
        </CanvasContextMenu>
        <WidgetLibraryModal />
        <WidgetSettingsModal />
        <CanvasSettingsDrawer />
        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            className:
              '!border !border-white/15 !bg-slate-900/85 !text-slate-100 !backdrop-blur-xl !font-sans !text-xs !rounded-xl',
          }}
        />
      </div>
    </ErrorBoundary>
  );
}

export default App;
