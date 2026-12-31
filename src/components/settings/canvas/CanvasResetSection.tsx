import { AlertTriangle, Database, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/core/i18n';
import { useAppStore } from '@/core/store/useAppStore';

interface CanvasResetSectionProps {
  drawerOpen: boolean;
  onGoToBackup: () => void;
}

export function CanvasResetSection({ drawerOpen, onGoToBackup }: CanvasResetSectionProps) {
  const { t } = useI18n();
  const resetToDefault = useAppStore((s) => s.resetToDefault);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!drawerOpen) {
      setConfirmReset(false);
    }
  }, [drawerOpen]);

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetToDefault();
    setConfirmReset(false);
    toast.success(t.canvasSettings.resetSuccess);
  };

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border border-rose-400/25 bg-rose-950/20 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-medium text-rose-100">
              {t.canvasSettings.resetCardTitle}
            </div>
            <p className="text-xs leading-relaxed text-rose-100/75">
              {t.canvasSettings.resetCardDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            size="icon"
            variant="outline"
            onClick={onGoToBackup}
            title={t.canvasSettings.backupFirstBtn}
            aria-label={t.canvasSettings.backupFirstBtn}
            className="shrink-0"
          >
            <Database className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant={confirmReset ? 'destructive' : 'outline'}
            onClick={handleReset}
            className={
              confirmReset
                ? 'flex-1'
                : 'flex-1 border-rose-400/35 text-rose-200 hover:bg-rose-500/20 hover:text-rose-50'
            }
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {confirmReset ? t.canvasSettings.resetConfirmBtn : t.canvasSettings.resetBtn}
          </Button>
        </div>
      </section>
    </div>
  );
}
