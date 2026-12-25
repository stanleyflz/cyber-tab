import { Check, Download, Sparkles, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  GRADIENT_PRESETS,
  preloadWallpaperCandidates,
  useDailyWallpaper,
} from '@/components/layout/WallpaperLayer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import {
  deleteWallpaperBlob,
  loadWallpaperBlob,
  saveWallpaperBlob,
} from '@/core/storage/storageAdapter';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, cn, getDateKey, isSafeHttpUrl } from '@/lib/utils';
import type { AccentColor, GlassMode, GradientPreset, WallpaperMode } from '@/types/schema';

const GLASS_PREVIEW_STYLES: Record<
  GlassMode,
  {
    frame: string;
    clock: string;
    bar: string;
    dot: string;
  }
> = {
  'dark-frost': {
    frame: 'bg-slate-900/85 border-white/15',
    clock: 'text-slate-100',
    bar: 'bg-white/20',
    dot: 'bg-white/25',
  },
  'light-frost': {
    frame: 'bg-slate-100/90 border-white/70',
    clock: 'text-slate-700',
    bar: 'bg-slate-400/40',
    dot: 'bg-slate-400/35',
  },
  crystal: {
    frame:
      'bg-gradient-to-br from-sky-500/25 via-indigo-500/20 to-slate-900/50 border-white/35',
    clock: 'text-white',
    bar: 'bg-white/35',
    dot: 'bg-white/40',
  },
};

export function CanvasThemeWallpaperSection() {
  const { t } = useI18n();
  const theme = useAppStore((s) => s.theme);
  const wallpaper = useAppStore((s) => s.wallpaper);
  const updateTheme = useAppStore((s) => s.updateTheme);
  const updateWallpaper = useAppStore((s) => s.updateWallpaper);
  const cycleDailyWallpaper = useAppStore((s) => s.cycleDailyWallpaper);

  const [isUploading, setIsUploading] = useState(false);
  const [localObjectUrl, setLocalObjectUrl] = useState<string | null>(null);
  const [localBlob, setLocalBlob] = useState<Blob | null>(null);
  const [previewBaseUrl, setPreviewBaseUrl] = useState<string | null>(null);
  const [previewIncoming, setPreviewIncoming] = useState<{ id: number; src: string } | null>(null);
  const [previewIncomingVisible, setPreviewIncomingVisible] = useState(false);
  const previewSlideIdRef = useRef(1);
  const previewActiveSrcRef = useRef<string | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);

  const { data: dailyData } = useDailyWallpaper(
    wallpaper.mode === 'daily',
    wallpaper.dailyIndex ?? 0,
  );

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadPreviewBlob = async () => {
      if (wallpaper.mode !== 'local' || !wallpaper.localBlobKey) {
        setLocalObjectUrl(null);
        setLocalBlob(null);
        return;
      }
      const blob = await loadWallpaperBlob(wallpaper.localBlobKey);
      if (!active) return;
      if (blob) {
        createdUrl = URL.createObjectURL(blob);
        setLocalBlob(blob);
        setLocalObjectUrl(createdUrl);
      } else {
        setLocalBlob(null);
        setLocalObjectUrl(null);
      }
    };

    void loadPreviewBlob();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [wallpaper.mode, wallpaper.localBlobKey]);

  const previewCandidates: string[] =
    wallpaper.mode === 'url' && isSafeHttpUrl(wallpaper.remoteUrl)
      ? [wallpaper.remoteUrl]
      : wallpaper.mode === 'local' && localObjectUrl
        ? [localObjectUrl]
        : wallpaper.mode === 'daily' && dailyData?.imageUrl
          ? dailyData.fallbackUrl
            ? [dailyData.imageUrl, dailyData.fallbackUrl]
            : [dailyData.imageUrl]
          : [];
  const previewCandidateKey = previewCandidates.join('\n');

  useEffect(() => {
    if (wallpaper.mode === 'gradient' || wallpaper.mode === 'solid') {
      previewActiveSrcRef.current = null;
      setPreviewIncoming(null);
      setPreviewIncomingVisible(false);
      setPreviewBaseUrl(null);
      return;
    }

    const candidates = previewCandidateKey ? previewCandidateKey.split('\n') : [];
    if (candidates.length === 0) return;
    if (previewActiveSrcRef.current && candidates.includes(previewActiveSrcRef.current)) {
      return;
    }

    let cancelled = false;
    const loadPreview = async () => {
      const loaded = await preloadWallpaperCandidates(candidates);
      if (cancelled || !loaded || previewActiveSrcRef.current === loaded) return;
      previewActiveSrcRef.current = loaded;
      setPreviewIncomingVisible(false);
      setPreviewIncoming({ id: previewSlideIdRef.current++, src: loaded });
    };

    void loadPreview();
    return () => {
      cancelled = true;
    };
  }, [wallpaper.mode, previewCandidateKey]);

  useEffect(() => {
    if (!previewIncoming) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setPreviewIncomingVisible(true);
      });
    });
    const timer = window.setTimeout(() => {
      setPreviewBaseUrl(previewIncoming.src);
      setPreviewIncoming(null);
      setPreviewIncomingVisible(false);
    }, 560);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [previewIncoming]);

  const handleLocalWallpaperUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error(t.canvasSettings.invalidImageFile);
      return;
    }
    setIsUploading(true);
    try {
      const blobKey = await saveWallpaperBlob(file, wallpaper.localBlobKey);
      updateWallpaper({ mode: 'local', localBlobKey: blobKey });
      toast.success(t.canvasSettings.uploadSuccess);
    } catch (error) {
      toast.error(
        `${t.canvasSettings.uploadFail}${error instanceof Error ? error.message : t.app.unknownError}`,
      );
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const handleDownloadLocalWallpaper = () => {
    if (!localBlob) return;
    const downloadUrl = URL.createObjectURL(localBlob);
    const ext = localBlob.type.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'png';
    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = `cybertab-wallpaper-${getDateKey()}.${ext}`;
    anchor.click();
    URL.revokeObjectURL(downloadUrl);
    toast.success(t.canvasSettings.downloadedToast);
  };

  const handleClearLocalWallpaper = async () => {
    if (wallpaper.localBlobKey) {
      await deleteWallpaperBlob(wallpaper.localBlobKey);
    }
    updateWallpaper({ mode: 'gradient', localBlobKey: null });
    toast.success(t.canvasSettings.clearSuccess);
  };

  const fallbackGradient =
    GRADIENT_PRESETS[wallpaper.presetGradient]?.style ?? GRADIENT_PRESETS['cyber-abyss'].style;

  return (
    <div className="space-y-4">
      {/* Appearance Card */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">
          {t.canvasSettings.appearanceCardTitle}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {(['dark-frost', 'light-frost', 'crystal'] as GlassMode[]).map((mode) => {
            const active = theme.glassMode === mode;
            const preview = GLASS_PREVIEW_STYLES[mode];
            return (
              <button
                key={mode}
                type="button"
                onClick={() => updateTheme({ glassMode: mode })}
                className="group flex flex-col items-center gap-2 focus-visible:outline-none"
              >
                <div
                  className={cn(
                    'flex h-16 w-full flex-col items-center justify-center gap-1.5 rounded-xl border p-2 transition-all',
                    preview.frame,
                    active
                      ? 'border-sky-400 ring-2 ring-sky-400/40'
                      : 'hover:border-white/35',
                  )}
                >
                  <span className={cn('font-mono text-[10px] font-semibold leading-none', preview.clock)}>
                    11:49
                  </span>
                  <div className={cn('h-1 w-10 rounded-full', preview.bar)} />
                  <div className="grid grid-cols-4 gap-1">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <span key={idx} className={cn('h-1.5 w-1.5 rounded-[3px]', preview.dot)} />
                    ))}
                  </div>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                    active
                      ? 'bg-sky-500/85 text-white'
                      : 'text-slate-300 group-hover:text-white',
                  )}
                >
                  {t.glassModes[mode].label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5 border-t border-white/10 pt-3.5">
          <Label>{t.canvasSettings.accentLabel}</Label>
          <div className="flex flex-wrap items-center gap-2.5">
            {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((colorKey) => {
              const palette = ACCENT_PALETTES[colorKey];
              const active = theme.accentColor === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => updateTheme({ accentColor: colorKey })}
                  aria-label={t.accents[colorKey]}
                  title={t.accents[colorKey]}
                  style={{ backgroundColor: palette.hex }}
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60',
                    active
                      ? 'scale-105 border-white ring-2 ring-white/40'
                      : 'border-white/20',
                  )}
                >
                  {active ? <Check className="h-3.5 w-3.5 text-slate-950 stroke-[2.5]" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.canvasSettings.glassBlurLabel}</Label>
              <span className="font-mono text-sky-300">{theme.glassBlur}px</span>
            </div>
            <Slider
              min={0}
              max={40}
              step={1}
              value={[theme.glassBlur]}
              onValueChange={([value]) => updateTheme({ glassBlur: value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.canvasSettings.cardOpacityLabel}</Label>
              <span className="font-mono text-sky-300">{theme.cardOpacity}%</span>
            </div>
            <Slider
              min={0}
              max={100}
              step={1}
              value={[theme.cardOpacity]}
              onValueChange={([value]) => updateTheme({ cardOpacity: value })}
            />
          </div>
        </div>
      </section>

      {/* Wallpaper Card */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="text-xs font-medium text-slate-200">
          {t.canvasSettings.wallpaperCardTitle}
        </div>

        <input
          ref={wallpaperInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleLocalWallpaperUpload}
        />

        <div className="relative h-36 w-full overflow-hidden rounded-xl border border-white/15">
          <div
            className="absolute inset-0"
            style={{
              background: wallpaper.mode === 'solid' ? wallpaper.solidColor : fallbackGradient,
            }}
          />
          {previewBaseUrl ? (
            <img
              src={previewBaseUrl}
              alt=""
              className="wallpaper-crossfade-layer absolute inset-0 h-full w-full object-cover"
              style={{
                filter: wallpaper.blur > 0 ? `blur(${Math.min(18, wallpaper.blur)}px)` : undefined,
                transform: wallpaper.blur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
          ) : null}
          {previewIncoming ? (
            <img
              key={previewIncoming.id}
              src={previewIncoming.src}
              alt=""
              className="wallpaper-crossfade-layer absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out"
              style={{
                opacity: previewIncomingVisible ? 1 : 0,
                filter: wallpaper.blur > 0 ? `blur(${Math.min(18, wallpaper.blur)}px)` : undefined,
                transform: wallpaper.blur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: `rgba(15, 23, 42, ${wallpaper.dimmer / 100})`,
            }}
          />

          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2.5 px-3">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => wallpaperInputRef.current?.click()}
              title={isUploading ? t.canvasSettings.uploading : t.canvasSettings.uploadWallpaper}
              aria-label={
                isUploading ? t.canvasSettings.uploading : t.canvasSettings.uploadWallpaper
              }
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/85 text-slate-900 shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
            </button>

            {wallpaper.mode === 'local' && localObjectUrl ? (
              <>
                <button
                  type="button"
                  onClick={handleDownloadLocalWallpaper}
                  title={t.canvasSettings.downloadWallpaper}
                  aria-label={t.canvasSettings.downloadWallpaper}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/85 text-slate-900 shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalWallpaper}
                  title={t.canvasSettings.clearLocal}
                  aria-label={t.canvasSettings.clearLocal}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-300/40 bg-rose-500/80 text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cycleDailyWallpaper(1);
                  toast.success(t.contextMenu.switchedDailyWallpaper);
                }}
                title={t.contextMenu.nextDailyWallpaper}
                aria-label={t.contextMenu.nextDailyWallpaper}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/85 text-slate-900 shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white"
              >
                <Sparkles className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t.canvasSettings.wallpaperSourceLabel}</Label>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {(['gradient', 'solid', 'url', 'local', 'daily'] as WallpaperMode[]).map((mode) => {
              const active = wallpaper.mode === mode;
              const modeHint =
                mode === 'local'
                  ? t.canvasSettings.localHint
                  : mode === 'daily'
                    ? t.canvasSettings.dailyHint
                    : undefined;
              return (
                <button
                  key={mode}
                  type="button"
                  title={modeHint}
                  onClick={() => updateWallpaper({ mode })}
                  className={cn(
                    'rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition-colors',
                    active
                      ? 'border-sky-300/60 bg-sky-400/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white',
                  )}
                >
                  {t.canvasSettings.wallpaperModes[mode]}
                </button>
              );
            })}
          </div>
        </div>

        {wallpaper.mode === 'gradient' ? (
          <div className="space-y-2">
            <Label>{t.canvasSettings.presetGradientLabel}</Label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(GRADIENT_PRESETS) as GradientPreset[]).map((presetKey) => {
                const preset = GRADIENT_PRESETS[presetKey];
                const active = wallpaper.presetGradient === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => updateWallpaper({ presetGradient: presetKey })}
                    className={cn(
                      'relative h-14 overflow-hidden rounded-xl border p-2 text-left transition-all',
                      active
                        ? 'border-white/75 ring-1 ring-white/40'
                        : 'border-white/15 hover:border-white/35',
                    )}
                    style={{ background: preset.style }}
                  >
                    <span className="rounded-md bg-slate-950/55 px-1.5 py-0.5 text-[11px] text-slate-100 backdrop-blur-sm">
                      {t.gradients[presetKey]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {wallpaper.mode === 'solid' ? (
          <div className="space-y-2">
            <Label htmlFor="solid-color-input">{t.canvasSettings.solidColorLabel}</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={wallpaper.solidColor}
                onChange={(e) => updateWallpaper({ solidColor: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded-lg border border-white/15 bg-transparent"
                aria-label={t.canvasSettings.pickBgColorAria}
              />
              <Input
                id="solid-color-input"
                value={wallpaper.solidColor}
                onChange={(e) => {
                  if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                    updateWallpaper({ solidColor: e.target.value });
                  }
                }}
                className="font-mono"
              />
            </div>
          </div>
        ) : null}

        {wallpaper.mode === 'url' ? (
          <div className="space-y-2">
            <Label htmlFor="remote-url-input">{t.canvasSettings.remoteUrlLabel}</Label>
            <Input
              id="remote-url-input"
              value={wallpaper.remoteUrl}
              onChange={(e) => updateWallpaper({ remoteUrl: e.target.value })}
              placeholder={t.canvasSettings.remoteUrlPlaceholder}
            />
          </div>
        ) : null}

        <div className="space-y-3 border-t border-white/10 pt-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.canvasSettings.wallpaperDimmer}</Label>
              <span className="font-mono text-sky-300">{wallpaper.dimmer}%</span>
            </div>
            <Slider
              min={0}
              max={90}
              step={1}
              value={[wallpaper.dimmer]}
              onValueChange={([value]) => updateWallpaper({ dimmer: value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <Label>{t.canvasSettings.wallpaperBlur}</Label>
              <span className="font-mono text-sky-300">{wallpaper.blur}px</span>
            </div>
            <Slider
              min={0}
              max={40}
              step={1}
              value={[wallpaper.blur]}
              onValueChange={([value]) => updateWallpaper({ blur: value })}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <Label htmlFor="cyber-grid-switch">{t.canvasSettings.showGridLines}</Label>
            <Switch
              id="cyber-grid-switch"
              checked={wallpaper.showCyberGrid}
              onCheckedChange={(checked) => updateWallpaper({ showCyberGrid: checked })}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
