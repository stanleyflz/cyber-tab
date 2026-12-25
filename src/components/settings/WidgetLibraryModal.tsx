import {
  Blocks,
  Check,
  ExternalLink,
  Globe,
  PenLine,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { type ComponentType, type MouseEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { SiteLogo } from '@/components/shared/SiteLogo';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useI18n } from '@/core/i18n';
import { resolveWidgetMeta, type WidgetCategory, widgetRegistry } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';
import { extractHostname, normalizeTargetUrl } from '@/lib/logoResolver';
import { ACCENT_PALETTES, cn, getModalGlassSurface } from '@/lib/utils';
import type { DesktopSpace } from '@/types/schema';
import type { ShortcutConfig } from '@/widgets/shortcut/schema';
import { CustomIconPane } from './library/CustomIconPane';
import {
  QUICK_SITE_CATEGORIES,
  QUICK_SITES_CATALOG,
  type QuickSiteCategory,
  type QuickSitePreset,
} from './library/quickSitesCatalog';

type LibrarySectionId = 'widgets' | 'sites' | 'custom';

const LIBRARY_SECTIONS: Array<{
  id: LibrarySectionId;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'widgets', icon: Blocks },
  { id: 'sites', icon: Globe },
  { id: 'custom', icon: PenLine },
];

function scrollPillIntoView(event: MouseEvent<HTMLButtonElement>) {
  event.currentTarget.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
    behavior: 'smooth',
  });
}

export function WidgetLibraryModal() {
  const { locale, t } = useI18n();
  const open = useAppStore((s) => s.libraryOpen);
  const targetGroupId = useAppStore((s) => s.libraryTargetGroupId);
  const groups = useAppStore((s) => s.groups);
  const widgets = useAppStore((s) => s.widgets);
  const desktops = useAppStore((s) => s.desktops);
  const activeDesktopId = useAppStore((s) => s.activeDesktopId);
  const theme = useAppStore((s) => s.theme);
  const closeWidgetLibrary = useAppStore((s) => s.closeWidgetLibrary);
  const addWidget = useAppStore((s) => s.addWidget);

  const [section, setSection] = useState<LibrarySectionId>('widgets');
  const [widgetCategory, setWidgetCategory] = useState<WidgetCategory | 'all'>('all');
  const [siteCategory, setSiteCategory] = useState<QuickSiteCategory>('popular');
  const [keyword, setKeyword] = useState('');
  const [selectedDesktopId, setSelectedDesktopId] = useState<string>(activeDesktopId);

  useEffect(() => {
    if (open) {
      setSelectedDesktopId(activeDesktopId);
    }
  }, [open, activeDesktopId]);

  const targetGroup = targetGroupId ? groups[targetGroupId] : undefined;

  const modalSurface = getModalGlassSurface(theme.glassMode, theme.cardOpacity, theme.glassBlur);
  const accent = ACCENT_PALETTES[theme.accentColor];
  const isLight = modalSurface.isLight;
  const isCrystal = theme.glassMode === 'crystal';

  const getDesktopLabel = (desk: DesktopSpace) => {
    if (desk.presetKey && desk.presetKey in t.sidebar.presets) {
      return t.sidebar.presets[desk.presetKey];
    }
    return desk.name;
  };

  // Built-in widgets exclude single `shortcut` because Quick Sites & Custom Icon cover URL icons directly.
  const builtInWidgets = useMemo(
    () => widgetRegistry.getAll().filter((def) => def.type !== 'shortcut'),
    [],
  );

  const widgetCategories = useMemo(() => {
    const present = new Set<WidgetCategory>();
    for (const def of builtInWidgets) {
      present.add(def.category);
    }
    return ['all', ...Array.from(present)] as Array<WidgetCategory | 'all'>;
  }, [builtInWidgets]);

  const filteredWidgets = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return builtInWidgets.filter((def) => {
      if (!q && widgetCategory !== 'all' && def.category !== widgetCategory) return false;
      const meta = resolveWidgetMeta(def, locale, t);
      if (!q) return true;
      return (
        meta.name.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q) ||
        def.type.toLowerCase().includes(q)
      );
    });
  }, [builtInWidgets, widgetCategory, keyword, locale, t]);

  const filteredSites = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return QUICK_SITES_CATALOG.filter((site) => {
      if (!q) {
        if (siteCategory === 'popular' && !site.popular) return false;
        if (siteCategory !== 'popular' && siteCategory !== 'all' && site.category !== siteCategory) {
          return false;
        }
        return true;
      }
      return (
        site.name.zh.toLowerCase().includes(q) ||
        site.name.en.toLowerCase().includes(q) ||
        site.desc.zh.toLowerCase().includes(q) ||
        site.desc.en.toLowerCase().includes(q) ||
        site.url.toLowerCase().includes(q)
      );
    });
  }, [siteCategory, keyword]);

  // Detect URLs already present on the chosen target desktop so Quick Sites can show an "Added" hint.
  const existingHostOrUrls = useMemo(() => {
    const targetWidgets =
      !targetGroup && selectedDesktopId !== activeDesktopId
        ? desktops.find((d) => d.id === selectedDesktopId)?.widgets ?? {}
        : widgets;
    const set = new Set<string>();
    for (const inst of Object.values(targetWidgets)) {
      if (inst.type === 'shortcut' && typeof inst.config.url === 'string') {
        const norm = normalizeTargetUrl(inst.config.url);
        if (norm) set.add(norm);
        const host = extractHostname(inst.config.url);
        if (host) set.add(host);
      }
    }
    return set;
  }, [targetGroup, selectedDesktopId, activeDesktopId, desktops, widgets]);

  const resolveTargetName = () => {
    if (targetGroup) return targetGroup.title;
    const desk = desktops.find((d) => d.id === selectedDesktopId);
    return desk ? getDesktopLabel(desk) : '';
  };

  const notifyAdded = (itemName: string) => {
    const dest = resolveTargetName();
    toast.success(
      targetGroup
        ? `${t.library.addedToGroupToast}: ${itemName}`
        : dest
          ? `${t.library.addedToDesktopToast} (${dest}): ${itemName}`
          : `${t.library.addedToDesktopToast}: ${itemName}`,
    );
  };

  const handleAddBuiltInWidget = (type: string, name: string) => {
    const createdId = addWidget(type, targetGroup?.id ?? null, {
      targetDesktopId: targetGroup ? null : selectedDesktopId,
    });
    if (createdId) {
      notifyAdded(name);
      closeWidgetLibrary();
    }
  };

  const handleAddQuickSite = (site: QuickSitePreset) => {
    const siteName = locale === 'zh' ? site.name.zh : site.name.en;
    const createdId = addWidget('shortcut', targetGroup?.id ?? null, {
      targetDesktopId: targetGroup ? null : selectedDesktopId,
      config: {
        name: siteName,
        url: site.url,
        iconMode: 'auto',
        bgColor: site.bgColor,
      },
    });
    if (createdId) {
      notifyAdded(siteName);
    }
  };

  const handleAddCustomShortcut = (config: Partial<ShortcutConfig>, closeAfter: boolean) => {
    const createdId = addWidget('shortcut', targetGroup?.id ?? null, {
      targetDesktopId: targetGroup ? null : selectedDesktopId,
      config: config as Record<string, unknown>,
    });
    if (createdId) {
      notifyAdded(config.name || 'Icon');
      if (closeAfter) {
        closeWidgetLibrary();
      }
    }
  };

  const ambientGradient = isLight
    ? `radial-gradient(ellipse 85% 45% at 15% 0%, ${accent.hex}24, transparent 70%)`
    : isCrystal
      ? `radial-gradient(ellipse 85% 50% at 15% 0%, ${accent.hex}2e, transparent 72%)`
      : `radial-gradient(ellipse 85% 45% at 15% 0%, ${accent.hex}1f, transparent 70%)`;

  const renderFilterPill = (key: string, label: string, active: boolean, onSelect: () => void) => (
    <button
      key={key}
      type="button"
      role="tab"
      aria-selected={active}
      onClick={(e) => {
        onSelect();
        scrollPillIntoView(e);
      }}
      style={
        active
          ? isLight
            ? { borderColor: `${accent.hex}85` }
            : { backgroundColor: `${accent.hex}28`, borderColor: `${accent.hex}80` }
          : undefined
      }
      className={cn(
        'relative shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
        accent.ring,
        active
          ? isLight
            ? ['bg-white/95 shadow-sm', accent.lightText]
            : 'text-white'
          : isLight
            ? 'border-slate-900/10 bg-slate-900/[0.04] text-slate-600 hover:bg-white/70 hover:text-slate-900'
            : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white',
      )}
    >
      {label}
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? closeWidgetLibrary() : undefined)}>
      <DialogContent
        data-custom-theme-surface="true"
        data-glass-mode={theme.glassMode}
        data-accent-color={theme.accentColor}
        style={{
          backgroundColor: modalSurface.backgroundColor,
          backgroundImage: ambientGradient,
          backdropFilter: modalSurface.backdropFilter,
          WebkitBackdropFilter: modalSurface.WebkitBackdropFilter,
          borderColor: modalSurface.borderColor,
          boxShadow: modalSurface.boxShadow,
        }}
        overlayClassName={cn(
          isLight
            ? 'bg-slate-900/35 backdrop-blur-sm'
            : isCrystal
              ? 'bg-slate-950/45 backdrop-blur-sm'
              : 'bg-slate-950/70 backdrop-blur-sm',
        )}
        closeClassName={cn(
          accent.ring,
          isLight
            ? 'text-slate-500 hover:bg-slate-900/10 hover:text-slate-900'
            : 'text-slate-300 hover:bg-white/12 hover:text-white',
        )}
        className={cn(
          'flex h-[min(620px,86dvh)] max-w-[920px] flex-col gap-0 overflow-hidden bg-transparent p-0 transition-[background-color,border-color,box-shadow] duration-200 sm:p-0',
          isLight ? 'text-slate-900' : 'text-slate-100',
        )}
      >
        <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden sm:flex-row">
          {/* Left Navigation Rail */}
          <aside
            className={cn(
              'flex w-full shrink-0 flex-col border-b sm:w-[178px] sm:border-b-0 sm:border-r',
              isLight
                ? 'border-slate-900/10 bg-slate-900/[0.035]'
                : isCrystal
                  ? 'border-white/15 bg-slate-950/25'
                  : 'border-white/10 bg-slate-950/45',
            )}
          >
            <div
              data-dialog-drag-handle="true"
              className={cn(
                'flex cursor-grab select-none items-center gap-2 border-b px-4 py-3.5 pr-12 active:cursor-grabbing sm:py-4 sm:pr-4',
                isLight ? 'border-slate-900/10' : 'border-white/10',
              )}
            >
              <span
                aria-hidden="true"
                className={cn('h-2.5 w-2.5 shrink-0 rounded-full', accent.dot)}
              />
              <DialogTitle
                className={cn('text-sm font-semibold', isLight ? 'text-slate-900' : 'text-white')}
              >
                {t.library.title}
              </DialogTitle>
            </div>

            <nav
              aria-label={t.library.title}
              className="scrollbar-none flex flex-row gap-1 overflow-x-auto p-2 sm:flex-1 sm:flex-col sm:gap-1 sm:overflow-y-auto sm:p-2.5"
            >
              {LIBRARY_SECTIONS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setKeyword('');
                    }}
                    className={cn(
                      'relative flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 sm:w-full sm:gap-2.5',
                      accent.ring,
                      active
                        ? isLight
                          ? ['bg-white/90 shadow-sm', accent.lightText]
                          : [accent.bgSoft, 'text-white']
                        : isLight
                          ? 'text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900'
                          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white',
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: accent.hex }}
                        className="absolute bottom-0 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full sm:bottom-auto sm:left-1 sm:top-1/2 sm:h-4 sm:w-1 sm:-translate-x-0 sm:-translate-y-1/2"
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
                      {t.library.nav[item.id]}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            {/* Top Bar: Search / Heading + Target Destination Selector */}
            <div
              data-dialog-drag-handle="true"
              className={cn(
                'flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3 sm:pr-12',
                isLight ? 'border-slate-900/10' : 'border-white/10',
              )}
            >
              {section !== 'custom' ? (
                <div data-no-drag="true" className="relative min-w-[180px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={
                      section === 'widgets'
                        ? t.library.searchWidgetsPlaceholder
                        : t.library.searchSitesPlaceholder
                    }
                    className={cn(
                      'h-8 pl-8 pr-7 text-xs focus-visible:border-transparent',
                      accent.ring,
                      isLight
                        ? 'border-slate-900/12 bg-white/80 text-slate-900 placeholder:text-slate-400'
                        : isCrystal
                          ? 'border-white/22 bg-white/[0.1] text-white placeholder:text-slate-300/70'
                          : 'border-white/15 bg-slate-900/65 text-slate-100 placeholder:text-slate-400',
                    )}
                    aria-label={t.library.searchAria}
                  />
                  {keyword ? (
                    <button
                      type="button"
                      onClick={() => setKeyword('')}
                      aria-label="Clear"
                      className="absolute right-2 top-2 rounded p-0.5 opacity-60 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{t.library.custom.heading}</div>
                  <div className="truncate text-[11px] opacity-65">
                    {t.library.custom.subheading}
                  </div>
                </div>
              )}

              {/* Destination: Target Group badge OR Desktop selector */}
              <div data-no-drag="true" className="flex shrink-0 items-center gap-1.5">
                <span className="text-[11px] opacity-70">{t.library.addToLabel}:</span>
                {targetGroup ? (
                  <Badge
                    variant="default"
                    className={cn(
                      'text-[11px]',
                      isLight
                        ? [accent.lightBgSoft, accent.lightBorderActive, accent.lightText]
                        : [accent.bgSoft, accent.borderActive, accent.text],
                    )}
                  >
                    {t.library.targetGroupPrefix}
                    {targetGroup.title}
                  </Badge>
                ) : (
                  <Select value={selectedDesktopId} onValueChange={setSelectedDesktopId}>
                    <SelectTrigger
                      className={cn(
                        'h-8 w-[124px] rounded-xl px-2.5 text-xs',
                        isLight
                          ? 'border-slate-900/12 bg-white/80 text-slate-900'
                          : 'border-white/15 bg-white/[0.07] text-slate-100',
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {desktops.map((desk) => (
                        <SelectItem key={desk.id} value={desk.id}>
                          {getDesktopLabel(desk)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* Sub-category filter bar (single-row scrollable) */}
            {section === 'widgets' ? (
              <div
                role="tablist"
                aria-label={t.library.nav.widgets}
                className="scrollbar-none flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pt-3 pb-1"
              >
                {widgetCategories.map((cat) =>
                  renderFilterPill(
                    cat,
                    t.categories[cat],
                    widgetCategory === cat,
                    () => setWidgetCategory(cat),
                  ),
                )}
              </div>
            ) : section === 'sites' ? (
              <div
                role="tablist"
                aria-label={t.library.nav.sites}
                className="scrollbar-none flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pt-3 pb-1"
              >
                {QUICK_SITE_CATEGORIES.map((cat) =>
                  renderFilterPill(
                    cat,
                    t.library.siteCategories[cat],
                    siteCategory === cat,
                    () => setSiteCategory(cat),
                  ),
                )}
              </div>
            ) : null}

            {/* Scrollable Body */}
            <ScrollArea key={section} className="min-h-0 flex-1">
              <div className="p-4">
                {section === 'widgets' ? (
                  filteredWidgets.length === 0 ? (
                    <div
                      className={cn(
                        'flex h-44 items-center justify-center rounded-2xl border border-dashed text-xs',
                        isLight
                          ? 'border-slate-900/15 text-slate-500'
                          : 'border-white/15 text-slate-400',
                      )}
                    >
                      {t.library.empty}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredWidgets.map((def) => {
                        const Icon = def.icon;
                        const meta = resolveWidgetMeta(def, locale, t);
                        return (
                          <div
                            key={def.type}
                            className={cn(
                              'group/card flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors duration-200',
                              isLight
                                ? 'border-slate-900/10 bg-white/65 shadow-[0_2px_10px_rgba(15,23,42,0.05)] hover:border-slate-900/20 hover:bg-white/90'
                                : isCrystal
                                  ? 'border-white/20 bg-white/[0.08] hover:border-white/35 hover:bg-white/[0.14]'
                                  : 'border-white/12 bg-white/[0.045] hover:border-white/25 hover:bg-white/[0.08]',
                            )}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={cn(
                                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-transform duration-200 group-hover/card:scale-105',
                                  isLight
                                    ? [accent.lightBgSoft, accent.lightBorderActive, accent.lightText]
                                    : [accent.bgSoft, accent.borderActive, accent.text],
                                )}
                              >
                                <Icon className="h-5 w-5" />
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <h3
                                    className={cn(
                                      'truncate text-sm font-semibold',
                                      isLight ? 'text-slate-900' : 'text-slate-100',
                                    )}
                                  >
                                    {meta.name}
                                  </h3>
                                  <Badge
                                    variant="secondary"
                                    className={cn(
                                      'shrink-0 text-[10px]',
                                      isLight
                                        ? 'border-slate-900/10 bg-slate-900/[0.06] text-slate-600'
                                        : isCrystal
                                          ? 'border-white/20 bg-white/12 text-slate-100'
                                          : 'border-white/10 bg-white/[0.06] text-slate-300',
                                    )}
                                  >
                                    {def.defaultSize.w}×{def.defaultSize.h}
                                  </Badge>
                                </div>
                                <p
                                  className={cn(
                                    'line-clamp-2 text-xs leading-relaxed',
                                    isLight ? 'text-slate-600' : 'text-slate-300/80',
                                  )}
                                >
                                  {meta.description}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-0.5">
                              <span className="text-[11px] opacity-55">
                                {t.categories[def.category]}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAddBuiltInWidget(def.type, meta.name)}
                                className={cn(
                                  'inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2',
                                  accent.ring,
                                  isLight ? accent.lightPrimaryBtn : accent.primaryBtn,
                                )}
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{t.library.addBtn}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : section === 'sites' ? (
                  filteredSites.length === 0 ? (
                    <div
                      className={cn(
                        'flex h-44 items-center justify-center rounded-2xl border border-dashed text-xs',
                        isLight
                          ? 'border-slate-900/15 text-slate-500'
                          : 'border-white/15 text-slate-400',
                      )}
                    >
                      {t.library.empty}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredSites.map((site) => {
                        const siteName = locale === 'zh' ? site.name.zh : site.name.en;
                        const siteDesc = locale === 'zh' ? site.desc.zh : site.desc.en;
                        const normUrl = normalizeTargetUrl(site.url) ?? site.url;
                        const host = extractHostname(site.url);
                        const isAdded =
                          existingHostOrUrls.has(normUrl) ||
                          (Boolean(host) && existingHostOrUrls.has(host));

                        return (
                          <div
                            key={site.id}
                            className={cn(
                              'group/site flex flex-col justify-between gap-2.5 rounded-2xl border p-3 transition-colors duration-150',
                              isLight
                                ? 'border-slate-900/10 bg-white/65 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:border-slate-900/20 hover:bg-white/90'
                                : isCrystal
                                  ? 'border-white/20 bg-white/[0.08] hover:border-white/35 hover:bg-white/[0.14]'
                                  : 'border-white/12 bg-white/[0.045] hover:border-white/25 hover:bg-white/[0.08]',
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              <SiteLogo
                                name={siteName}
                                url={site.url}
                                iconMode="auto"
                                customIconUrl=""
                                bgColor={site.bgColor}
                                tintLogoBackground={false}
                                iconShape="squircle"
                                size="sm"
                                glassMode={theme.glassMode}
                                elevated={false}
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center justify-between gap-1">
                                  <h3
                                    className={cn(
                                      'truncate text-xs font-semibold',
                                      isLight ? 'text-slate-900' : 'text-slate-100',
                                    )}
                                  >
                                    {siteName}
                                  </h3>
                                  <a
                                    href={normUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={host}
                                    aria-label={siteName}
                                    className="shrink-0 rounded p-0.5 opacity-40 transition-opacity hover:opacity-90"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                                <p
                                  className={cn(
                                    'line-clamp-2 text-[11px] leading-snug',
                                    isLight ? 'text-slate-600' : 'text-slate-300/75',
                                  )}
                                >
                                  {siteDesc}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-[10px] opacity-45">
                                {host}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAddQuickSite(site)}
                                className={cn(
                                  'inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2',
                                  accent.ring,
                                  isAdded
                                    ? isLight
                                      ? 'border-slate-900/15 bg-slate-900/[0.06] text-slate-700'
                                      : 'border-white/15 bg-white/10 text-slate-200'
                                    : isLight
                                      ? accent.lightPrimaryBtn
                                      : accent.primaryBtn,
                                )}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="h-3 w-3" />
                                    <span>{t.library.addedBtn}</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3 w-3" />
                                    <span>{t.library.addBtn}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <CustomIconPane
                    glassMode={theme.glassMode}
                    isLight={isLight}
                    isCrystal={isCrystal}
                    accent={accent}
                    onAddShortcut={handleAddCustomShortcut}
                  />
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
