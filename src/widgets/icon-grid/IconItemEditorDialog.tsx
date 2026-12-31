import { AlertCircle, Check, CheckCircle2, Type, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import { cn } from '@/lib/utils';
import { extractHostname, normalizeTargetUrl } from '@/lib/logoResolver';
import {
  SHORTCUT_COLOR_PRESETS,
  type ShortcutIconMode,
  type ShortcutShape,
} from '@/widgets/shortcut/schema';
import { SiteLogo } from '@/components/shared/SiteLogo';
import type { IconEntry } from './schema';

interface IconItemEditorDialogProps {
  open: boolean;
  initialItem: IconEntry | null;
  iconShape: ShortcutShape;
  iconOpacity: number;
  onOpenChange: (open: boolean) => void;
  onSave: (item: Omit<IconEntry, 'id'> & { id?: string }) => void;
}

export function IconItemEditorDialog({
  open,
  initialItem,
  iconShape,
  iconOpacity,
  onOpenChange,
  onSave,
}: IconItemEditorDialogProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [iconMode, setIconMode] = useState<ShortcutIconMode>('auto');
  const [customIconUrl, setCustomIconUrl] = useState('');
  const [iconText, setIconText] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#38bdf8');
  const [tintLogoBackground, setTintLogoBackground] = useState(false);
  const [logoStatus, setLogoStatus] = useState<'logo' | 'monogram'>('monogram');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialItem) {
      setName(initialItem.name);
      setUrl(initialItem.url);
      setIconMode(initialItem.iconMode);
      setCustomIconUrl(initialItem.customIconUrl);
      setIconText(initialItem.iconText ?? '');
      setTextColor(initialItem.textColor ?? '#ffffff');
      setBgColor(initialItem.bgColor);
      setTintLogoBackground(initialItem.tintLogoBackground);
    } else {
      setName('');
      setUrl('');
      setIconMode('auto');
      setCustomIconUrl('');
      setIconText('');
      setTextColor('#ffffff');
      setBgColor('#38bdf8');
      setTintLogoBackground(false);
    }
    setErrorMsg(null);
  }, [open, initialItem]);

  const handleUrlChange = (nextUrl: string) => {
    setUrl(nextUrl);
    setErrorMsg(null);
    if (!name.trim()) {
      const host = extractHostname(nextUrl);
      if (host) {
        setName(host.split('.')[0]);
      }
    }
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg(t.iconGrid.nameRequired);
      return;
    }
    const normalized = normalizeTargetUrl(url);
    if (!normalized) {
      setErrorMsg(t.iconGrid.urlInvalid);
      return;
    }
    onSave({
      id: initialItem?.id,
      name: trimmedName.slice(0, 32),
      url: normalized,
      iconMode,
      customIconUrl: customIconUrl.trim(),
      iconText: iconText.trim().slice(0, 6),
      textColor,
      bgColor,
      tintLogoBackground,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{initialItem ? t.iconGrid.editTitle : t.iconGrid.addTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-950/50 p-3.5">
            <SiteLogo
              name={name}
              url={url}
              iconMode={iconMode}
              customIconUrl={customIconUrl}
              iconText={iconText}
              textColor={textColor}
              bgColor={bgColor}
              iconOpacity={iconOpacity}
              tintLogoBackground={tintLogoBackground}
              iconShape={iconShape}
              size="lg"
              onStatusChange={setLogoStatus}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="truncate text-sm font-semibold text-slate-100">
                {name.trim() || t.shortcut.unnamed}
              </div>
              <div className="truncate font-mono text-[11px] text-slate-400">
                {extractHostname(url) || t.shortcut.invalidUrl}
              </div>
              <span
                title={
                  logoStatus === 'logo' ? t.shortcut.logoFound : t.shortcut.monogramFallback
                }
                aria-label={
                  logoStatus === 'logo' ? t.shortcut.logoFound : t.shortcut.monogramFallback
                }
                className={cn(
                  'inline-flex h-6 w-6 items-center justify-center rounded-full border',
                  logoStatus === 'logo'
                    ? 'border-sky-300/40 bg-sky-400/20 text-sky-200'
                    : 'border-white/15 bg-white/10 text-slate-300',
                )}
              >
                {logoStatus === 'logo' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Type className="h-3.5 w-3.5" />
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="icon-item-name">{t.shortcut.siteName}</Label>
              <Input
                id="icon-item-name"
                value={name}
                maxLength={32}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={t.shortcut.siteNamePlaceholder}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="icon-item-url">{t.shortcut.targetUrl}</Label>
              <Input
                id="icon-item-url"
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t.shortcut.iconSource}</Label>
            <Select
              value={iconMode}
              onValueChange={(value) => setIconMode(value as ShortcutIconMode)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">{t.shortcut.iconModes.auto}</SelectItem>
                <SelectItem value="custom-url">{t.shortcut.iconModes['custom-url']}</SelectItem>
                <SelectItem value="monogram">{t.shortcut.iconModes.monogram}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {iconMode === 'custom-url' ? (
            <div className="space-y-1.5">
              <Label htmlFor="icon-item-custom">{t.shortcut.customIconUrl}</Label>
              <Input
                id="icon-item-custom"
                value={customIconUrl}
                onChange={(e) => setCustomIconUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t.shortcut.iconColor}</Label>
              <span className="font-mono text-[11px] uppercase text-slate-400">{bgColor}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SHORTCUT_COLOR_PRESETS.map((preset) => {
                const active = bgColor.toLowerCase() === preset.hex.toLowerCase();
                const colorLabel = t.iconGrid.colors[preset.key];
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={colorLabel}
                    aria-label={colorLabel}
                    onClick={() => setBgColor(preset.hex)}
                    style={{ backgroundColor: preset.hex }}
                    className={cn(
                      'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110',
                      active ? 'scale-110 border-white shadow-lg' : 'border-transparent',
                    )}
                  />
                );
              })}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label={t.shortcut.customColorAria}
                className="h-7 w-9 cursor-pointer rounded-md border border-white/20 bg-transparent"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="icon-item-tint">{t.shortcut.tintLogoBg}</Label>
            <Switch
              id="icon-item-tint"
              checked={tintLogoBackground}
              onCheckedChange={setTintLogoBackground}
            />
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            title={t.widgetSettings.cancel}
            aria-label={t.widgetSettings.cancel}
          >
            <X className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            onClick={handleSubmit}
            title={t.iconGrid.saveButton}
            aria-label={t.iconGrid.saveButton}
          >
            <Check className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
