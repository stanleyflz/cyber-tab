import { AlertTriangle, Check, Copy, Download, Upload } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/core/i18n';
import {
  type ExportFormat,
  parseAndValidateImport,
  serializeState,
} from '@/core/storage/importExport';
import { useAppStore } from '@/core/store/useAppStore';
import { getDateKey } from '@/lib/utils';

interface CanvasBackupSectionProps {
  drawerOpen: boolean;
}

export function CanvasBackupSection({ drawerOpen }: CanvasBackupSectionProps) {
  const { t } = useI18n();
  const locale = useAppStore((s) => s.locale);
  const wallpaper = useAppStore((s) => s.wallpaper);
  const theme = useAppStore((s) => s.theme);
  const widgets = useAppStore((s) => s.widgets);
  const groups = useAppStore((s) => s.groups);
  const desktops = useAppStore((s) => s.desktops);
  const getPersistedSnapshot = useAppStore((s) => s.getPersistedSnapshot);
  const applyImportedState = useAppStore((s) => s.applyImportedState);

  const [exportFormat, setExportFormat] = useState<ExportFormat>('yaml');
  const [includeLocalWallpaper, setIncludeLocalWallpaper] = useState(false);
  const [exportPreview, setExportPreview] = useState('');
  const [importText, setImportText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);

  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    let active = true;
    const refreshPreview = async () => {
      const snapshot = getPersistedSnapshot();
      const serialized = await serializeState(snapshot, exportFormat, {
        includeLocalWallpaper: false,
      });
      if (active) {
        setExportPreview(serialized);
      }
    };
    void refreshPreview();
    return () => {
      active = false;
    };
  }, [
    drawerOpen,
    exportFormat,
    locale,
    wallpaper,
    theme,
    widgets,
    groups,
    desktops,
    getPersistedSnapshot,
  ]);

  const handleExportDownload = async () => {
    try {
      const text = await serializeState(getPersistedSnapshot(), exportFormat, {
        includeLocalWallpaper,
      });
      const mime = exportFormat === 'json' ? 'application/json' : 'text/yaml';
      const ext = exportFormat === 'json' ? 'json' : 'yaml';
      const blob = new Blob([text], { type: `${mime};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cybertab-backup-${getDateKey()}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t.canvasSettings.exportedToast);
    } catch (error) {
      toast.error(
        `${t.canvasSettings.exportFail}${error instanceof Error ? error.message : t.app.unknownError}`,
      );
    }
  };

  const handleCopyExport = async () => {
    try {
      const text = await serializeState(getPersistedSnapshot(), exportFormat, {
        includeLocalWallpaper,
      });
      await navigator.clipboard.writeText(text);
      toast.success(t.canvasSettings.copiedToast);
    } catch {
      toast.error(t.canvasSettings.copyFail);
    }
  };

  const runImport = async (raw: string) => {
    setImportErrors([]);
    setImportWarnings([]);
    const result = await parseAndValidateImport(raw);
    if (!result.ok) {
      setImportErrors(result.errors);
      toast.error(t.canvasSettings.importFailToast);
      return;
    }
    applyImportedState(result.state);
    setImportWarnings(result.warnings);
    setImportText('');
    toast.success(t.canvasSettings.importSuccessToast);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await runImport(text);
    } catch (error) {
      toast.error(
        `${t.canvasSettings.readFileFail}${error instanceof Error ? error.message : t.app.unknownError}`,
      );
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center justify-between">
          <Label>{t.canvasSettings.exportFormat}</Label>
          <div className="flex gap-1.5">
            {(['yaml', 'json'] as ExportFormat[]).map((fmt) => (
              <Button
                key={fmt}
                size="sm"
                variant={exportFormat === fmt ? 'default' : 'outline'}
                onClick={() => setExportFormat(fmt)}
                className="h-7 px-2.5 font-mono uppercase"
              >
                {fmt}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Switch
              id="embed-wallpaper-switch"
              checked={includeLocalWallpaper}
              onCheckedChange={setIncludeLocalWallpaper}
            />
            <Label htmlFor="embed-wallpaper-switch">{t.canvasSettings.embedWallpaper}</Label>
          </div>
          <div className="flex gap-1.5">
            <Button
              size="icon"
              variant="secondary"
              onClick={handleCopyExport}
              title={t.canvasSettings.copy}
              aria-label={t.canvasSettings.copy}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              onClick={handleExportDownload}
              title={t.canvasSettings.downloadBackup}
              aria-label={t.canvasSettings.downloadBackup}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Textarea
          readOnly
          value={exportPreview}
          aria-label={t.canvasSettings.previewAria}
          className="h-36 resize-none text-[11px] text-slate-300"
        />
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center justify-between">
          <Label>{t.canvasSettings.importTitle}</Label>
          <input
            ref={importFileRef}
            type="file"
            accept=".yaml,.yml,.json,text/yaml,application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <div className="flex gap-1.5">
            <Button
              size="icon"
              variant="outline"
              onClick={() => importFileRef.current?.click()}
              title={t.canvasSettings.chooseFile}
              aria-label={t.canvasSettings.chooseFile}
            >
              <Upload className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              disabled={!importText.trim()}
              onClick={() => void runImport(importText)}
              title={t.canvasSettings.validateApply}
              aria-label={t.canvasSettings.validateApply}
            >
              <Check className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={t.canvasSettings.pastePlaceholder}
          aria-label={t.canvasSettings.pasteAria}
          className="h-28"
        />

        {importErrors.length > 0 ? (
          <div
            role="alert"
            className="space-y-1 rounded-lg border border-rose-400/40 bg-rose-950/35 p-3 text-xs text-rose-200"
          >
            <div className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.canvasSettings.importFailTitle}
            </div>
            {importErrors.map((err) => (
              <p key={err} className="font-mono text-[11px] text-rose-200/90">
                {err}
              </p>
            ))}
          </div>
        ) : null}

        {importWarnings.length > 0 ? (
          <div className="space-y-1 rounded-lg border border-amber-400/40 bg-amber-950/30 p-3 text-xs text-amber-200">
            <div className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.canvasSettings.importWarnTitle}
            </div>
            {importWarnings.map((warn) => (
              <p key={warn} className="text-[11px] text-amber-100/90">
                {warn}
              </p>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
