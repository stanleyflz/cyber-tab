import { AlertCircle, Check, Globe, Plus, Sparkles, Type } from 'lucide-react';
import { useRef, useState } from 'react';
import { SiteLogo } from '@/components/shared/SiteLogo';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useI18n } from '@/core/i18n';
import { extractHostname, normalizeTargetUrl } from '@/lib/logoResolver';
import { type AccentPalette, cn } from '@/lib/utils';
import type { GlassMode } from '@/types/schema';
import {
  SHORTCUT_COLOR_PRESETS,
  SHORTCUT_TEXT_COLOR_PRESETS,
  type ShortcutConfig,
  type ShortcutShape,
} from '@/widgets/shortcut/schema';

interface CustomIconPaneProps {
  glassMode: GlassMode;
  isLight: boolean;
  isCrystal: boolean;
  accent: AccentPalette;
  onAddShortcut: (config: Partial<ShortcutConfig>, closeAfter: boolean) => void;
}

function deriveNameFromHost(rawUrl: string): string {
  const host = extractHostname(rawUrl);
  if (!host) return '';
  const seg = host.split('.')[0] ?? '';
  if (!seg) return '';
  return seg.charAt(0).toUpperCase() + seg.slice(1);
}

export function CustomIconPane({
  glassMode,
  isLight,
  isCrystal,
  accent,
  onAddShortcut,
}: CustomIconPaneProps) {
  const { t } = useI18n();
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [iconMode, setIconMode] = useState<'monogram' | 'auto'>('monogram');
  const [iconText, setIconText] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#0ea5e9');
  const [iconShape, setIconShape] = useState<ShortcutShape>('squircle');
  const [tintLogoBackground, setTintLogoBackground] = useState(false);
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cardClass = cn(
    'space-y-3.5 rounded-2xl border p-4 transition-colors',
    isLight
      ? 'border-slate-900/10 bg-white/65 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
      : isCrystal
        ? 'border-white/20 bg-white/[0.08]'
        : 'border-white/12 bg-white/[0.045]',
  );

  const inputClass = cn(
    'h-9 text-xs focus-visible:border-transparent',
    accent.ring,
    isLight
      ? 'border-slate-900/12 bg-white/85 text-slate-900 placeholder:text-slate-400'
      : isCrystal
        ? 'border-white/22 bg-white/[0.1] text-white placeholder:text-slate-300/70'
        : 'border-white/15 bg-slate-900/65 text-slate-100 placeholder:text-slate-400',
  );

  const handleUrlChange = (nextUrl: string) => {
    setUrl(nextUrl);
    setErrorMsg(null);
    if (!name.trim()) {
      const derived = deriveNameFromHost(nextUrl);
      if (derived) {
        setName(derived);
      }
    }
  };

  const handleFetchLogo = () => {
    const normalized = normalizeTargetUrl(url);
    if (!normalized) {
      setErrorMsg(t.library.custom.urlError);
      urlInputRef.current?.focus();
      return;
    }
    setUrl(normalized);
    if (!name.trim()) {
      const derived = deriveNameFromHost(normalized);
      if (derived) setName(derived);
    }
    setIconMode('auto');
    setErrorMsg(null);
  };

  const handleSubmit = (closeAfter: boolean) => {
    const normalized = normalizeTargetUrl(url);
    if (!normalized) {
      setErrorMsg(t.library.custom.urlError);
      urlInputRef.current?.focus();
      return;
    }
    const resolvedName = (name.trim() || deriveNameFromHost(normalized)).slice(0, 32);
    if (!resolvedName) {
      setErrorMsg(t.library.custom.nameError);
      return;
    }

    onAddShortcut(
      {
        name: resolvedName,
        url: normalized,
        iconMode,
        customIconUrl: '',
        iconText: iconText.trim().slice(0, 6),
        textColor,
        bgColor,
        iconShape,
        tintLogoBackground,
        openInNewTab,
        showTitle: true,
      },
      closeAfter,
    );

    if (!closeAfter) {
      setUrl('');
      setName('');
      setIconText('');
      setErrorMsg(null);
      window.requestAnimationFrame(() => {
        urlInputRef.current?.focus();
      });
    }
  };

  const previewName = name.trim() || deriveNameFromHost(url) || 'Cyber';

  return (
    <div className="space-y-3.5">
      {/* Card 1: URL & Site Name */}
      <section className={cardClass}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label
              htmlFor="lib-custom-url"
              className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}
            >
              {t.library.custom.urlLabel}
            </Label>
            <div className="flex gap-2">
              <Input
                ref={urlInputRef}
                id="lib-custom-url"
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit(true);
                  }
                }}
                placeholder={t.library.custom.urlPlaceholder}
                className={cn(inputClass, 'flex-1 font-mono')}
              />
              <button
                type="button"
                onClick={handleFetchLogo}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                  accent.ring,
                  isLight ? accent.lightPrimaryBtn : accent.primaryBtn,
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.library.custom.fetchLogoBtn}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label
              htmlFor="lib-custom-name"
              className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}
            >
              {t.library.custom.nameLabel}
            </Label>
            <Input
              id="lib-custom-name"
              value={name}
              maxLength={32}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit(true);
                }
              }}
              placeholder={t.library.custom.namePlaceholder}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Card 2: Icon Mode (Text vs Site Logo — no image upload), Text Color, Bg Color & Shape */}
      <section className={cardClass}>
        <div className="flex flex-wrap items-center gap-4">
          {/* Mode selector tiles */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIconMode('monogram')}
              className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
            >
              <div
                style={iconMode === 'monogram' ? { borderColor: accent.hex } : undefined}
                className={cn(
                  'relative flex h-[74px] w-[74px] items-center justify-center rounded-2xl border-2 p-1.5 transition-transform group-hover:scale-105',
                  iconMode === 'monogram'
                    ? 'shadow-md'
                    : isLight
                      ? 'border-slate-900/10 bg-slate-900/[0.03]'
                      : 'border-white/12 bg-white/[0.03]',
                )}
              >
                <SiteLogo
                  name={previewName}
                  url={url}
                  iconMode="monogram"
                  customIconUrl=""
                  iconText={iconText}
                  textColor={textColor}
                  bgColor={bgColor}
                  iconShape={iconShape}
                  tintLogoBackground
                  glassMode={glassMode}
                  elevated={false}
                  size="md"
                />
                {iconMode === 'monogram' ? (
                  <span
                    style={{ backgroundColor: accent.hex }}
                    className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-slate-950 shadow"
                  >
                    <Check className="h-3 w-3 stroke-[2.75]" />
                  </span>
                ) : null}
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[11px] font-medium',
                  iconMode === 'monogram'
                    ? isLight
                      ? accent.lightText
                      : accent.text
                    : isLight
                      ? 'text-slate-600'
                      : 'text-slate-400',
                )}
              >
                <Type className="h-3 w-3" />
                {t.library.custom.modeText}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIconMode('auto')}
              className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
            >
              <div
                style={iconMode === 'auto' ? { borderColor: accent.hex } : undefined}
                className={cn(
                  'relative flex h-[74px] w-[74px] items-center justify-center rounded-2xl border-2 p-1.5 transition-transform group-hover:scale-105',
                  iconMode === 'auto'
                    ? 'shadow-md'
                    : isLight
                      ? 'border-slate-900/10 bg-slate-900/[0.03]'
                      : 'border-white/12 bg-white/[0.03]',
                )}
              >
                <SiteLogo
                  name={previewName}
                  url={url || 'https://github.com'}
                  iconMode="auto"
                  customIconUrl=""
                  iconText={iconText}
                  textColor={textColor}
                  bgColor={bgColor}
                  iconShape={iconShape}
                  tintLogoBackground={tintLogoBackground}
                  glassMode={glassMode}
                  elevated={false}
                  size="md"
                />
                {iconMode === 'auto' ? (
                  <span
                    style={{ backgroundColor: accent.hex }}
                    className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-slate-950 shadow"
                  >
                    <Check className="h-3 w-3 stroke-[2.75]" />
                  </span>
                ) : null}
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[11px] font-medium',
                  iconMode === 'auto'
                    ? isLight
                      ? accent.lightText
                      : accent.text
                    : isLight
                      ? 'text-slate-600'
                      : 'text-slate-400',
                )}
              >
                <Globe className="h-3 w-3" />
                {t.library.custom.modeAuto}
              </span>
            </button>
          </div>

          {/* Icon Text input */}
          <div className="min-w-[180px] flex-1 space-y-1.5">
            <Label
              htmlFor="lib-custom-icontext"
              className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}
            >
              {t.library.custom.iconTextLabel}
            </Label>
            <Input
              id="lib-custom-icontext"
              value={iconText}
              maxLength={6}
              onChange={(e) => {
                setIconText(e.target.value);
                if (e.target.value.trim()) {
                  setIconMode('monogram');
                }
              }}
              placeholder={t.library.custom.iconTextPlaceholder}
              className={inputClass}
            />
          </div>
        </div>

        {/* Text Color */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}>
              {t.library.custom.textColorLabel}
            </Label>
            <span className="font-mono text-[11px] uppercase opacity-60">{textColor}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SHORTCUT_TEXT_COLOR_PRESETS.map((preset) => {
              const active = textColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  aria-label={`${t.library.custom.textColorLabel} ${preset.hex}`}
                  onClick={() => {
                    setTextColor(preset.hex);
                    setIconMode('monogram');
                  }}
                  style={{
                    backgroundColor: preset.hex,
                    borderColor: active ? accent.hex : undefined,
                  }}
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-transform hover:scale-110',
                    active
                      ? 'scale-110 shadow'
                      : isLight
                        ? 'border-slate-900/20'
                        : 'border-white/25',
                  )}
                />
              );
            })}
            <input
              type="color"
              value={textColor}
              onChange={(e) => {
                setTextColor(e.target.value);
                setIconMode('monogram');
              }}
              aria-label={t.library.custom.textColorLabel}
              className="h-6 w-8 cursor-pointer rounded border border-current/20 bg-transparent"
            />
          </div>
        </div>

        {/* Background Color */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}>
              {t.library.custom.bgColorLabel}
            </Label>
            <span className="font-mono text-[11px] uppercase opacity-60">{bgColor}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SHORTCUT_COLOR_PRESETS.map((preset) => {
              const active = bgColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  aria-label={`${t.library.custom.bgColorLabel} ${preset.hex}`}
                  onClick={() => setBgColor(preset.hex)}
                  style={{ backgroundColor: preset.hex }}
                  className={cn(
                    'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                    active
                      ? isLight
                        ? 'scale-110 border-slate-900 shadow'
                        : 'scale-110 border-white shadow'
                      : 'border-transparent',
                  )}
                />
              );
            })}
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              aria-label={t.library.custom.bgColorLabel}
              className="h-6 w-8 cursor-pointer rounded border border-current/20 bg-transparent"
            />
          </div>
        </div>

        {/* Shape + Quick toggles */}
        <div className="grid grid-cols-1 gap-3 border-t border-current/10 pt-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-200')}>
              {t.library.custom.shapeLabel}
            </Label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['squircle', 'circle', 'tech-cut'] as ShortcutShape[]).map((shapeKey) => {
                const active = iconShape === shapeKey;
                return (
                  <button
                    key={shapeKey}
                    type="button"
                    onClick={() => setIconShape(shapeKey)}
                    className={cn(
                      'rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors',
                      active
                        ? isLight
                          ? [accent.lightBgSoft, accent.lightBorderActive, accent.lightText]
                          : [accent.bgSoft, accent.borderActive, 'text-white']
                        : isLight
                          ? 'border-slate-900/10 bg-white/50 text-slate-600 hover:text-slate-900'
                          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25',
                    )}
                  >
                    {t.shortcut.shapes[shapeKey]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-center gap-2">
            {iconMode === 'auto' ? (
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="lib-custom-tint"
                  className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-300')}
                >
                  {t.shortcut.tintLogoBg}
                </Label>
                <Switch
                  id="lib-custom-tint"
                  checked={tintLogoBackground}
                  onCheckedChange={setTintLogoBackground}
                />
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="lib-custom-newtab"
                className={cn('text-xs', isLight ? 'text-slate-700' : 'text-slate-300')}
              >
                {t.shortcut.openInNewTab}
              </Label>
              <Switch
                id="lib-custom-newtab"
                checked={openInNewTab}
                onCheckedChange={setOpenInNewTab}
              />
            </div>
          </div>
        </div>
      </section>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Actions: Add vs Add & Continue */}
      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => handleSubmit(true)}
          style={{
            backgroundColor: accent.hex,
            color: '#0f172a',
          }}
          className={cn(
            'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-semibold shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2',
            accent.ring,
          )}
        >
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>{t.library.custom.addAndClose}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSubmit(false)}
          className={cn(
            'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
            accent.ring,
            isLight
              ? 'border-slate-900/15 bg-white/80 text-slate-800 hover:bg-white'
              : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/18',
          )}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.library.custom.addAndContinue}</span>
        </button>
      </div>
    </div>
  );
}
