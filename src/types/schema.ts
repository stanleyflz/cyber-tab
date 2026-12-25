import { z } from 'zod';

export const CURRENT_SCHEMA_VERSION = 6;

export const LocaleSchema = z.enum(['zh', 'en']);
export type Locale = z.infer<typeof LocaleSchema>;

export const GlassModeSchema = z.enum(['dark-frost', 'light-frost', 'crystal']);
export type GlassMode = z.infer<typeof GlassModeSchema>;

export const WallpaperModeSchema = z.enum(['gradient', 'solid', 'url', 'local', 'daily']);
export type WallpaperMode = z.infer<typeof WallpaperModeSchema>;

export const GradientPresetSchema = z.enum([
  'cyber-abyss',
  'neon-matrix',
  'deep-nebula',
  'aurora-protocol',
]);
export type GradientPreset = z.infer<typeof GradientPresetSchema>;

export const AccentColorSchema = z.enum(['cyan', 'violet', 'emerald', 'amber', 'rose', 'sky']);
export type AccentColor = z.infer<typeof AccentColorSchema>;

export const WidgetBlurModeSchema = z.enum(['none', 'sm', 'md', 'xl']);
export type WidgetBlurMode = z.infer<typeof WidgetBlurModeSchema>;

export const WidgetAppearanceSchema = z.object({
  // null means inherit global canvas card opacity; 0~100 overrides per widget.
  opacity: z.number().min(0).max(100).nullable().default(null),
  // null means inherit global canvas glass blur (px); 0~40 overrides per widget.
  blurPx: z.number().min(0).max(40).nullable().default(null),
  accentColor: z.union([AccentColorSchema, z.literal('inherit')]).default('inherit'),
  showBorder: z.boolean().default(true),
  // Retained for backward-compatibility with v1.0/v1.1 backups.
  blurMode: WidgetBlurModeSchema.default('md'),
});
export type WidgetAppearance = z.infer<typeof WidgetAppearanceSchema>;

export const WallpaperConfigSchema = z.object({
  mode: WallpaperModeSchema.default('gradient'),
  presetGradient: GradientPresetSchema.default('cyber-abyss'),
  solidColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#0f172a'),
  remoteUrl: z.string().default(''),
  localBlobKey: z.string().nullable().default(null),
  blur: z.number().min(0).max(40).default(0),
  dimmer: z.number().min(0).max(90).default(18),
  showCyberGrid: z.boolean().default(false),
  dailyIndex: z.number().int().min(0).max(7).default(0),
});
export type WallpaperConfig = z.infer<typeof WallpaperConfigSchema>;

export const SidebarPositionSchema = z.enum(['left', 'right', 'top', 'bottom']);
export type SidebarPosition = z.infer<typeof SidebarPositionSchema>;

export const DesktopSwitchEffectSchema = z.enum(['slide', 'glide', 'none']);
export type DesktopSwitchEffect = z.infer<typeof DesktopSwitchEffectSchema>;

export const SidebarConfigSchema = z.object({
  position: SidebarPositionSchema.default('left'),
  defaultExpanded: z.boolean().default(true),
  widthPx: z.number().int().min(56).max(480).default(72),
});
export type SidebarConfig = z.infer<typeof SidebarConfigSchema>;

export const ThemeConfigSchema = z.object({
  glassMode: GlassModeSchema.default('dark-frost'),
  glassBlur: z.number().min(0).max(40).default(18),
  accentColor: AccentColorSchema.default('sky'),
  cardOpacity: z.number().min(0).max(100).default(44),
  gridCols: z.number().int().min(8).max(24).default(12),
  rowHeight: z.number().int().min(48).max(120).default(88),
  gap: z.number().int().min(8).max(32).default(16),
  swipeSwitchDesktop: z.boolean().default(true),
  desktopSwitchEffect: DesktopSwitchEffectSchema.default('slide'),
  sidebar: SidebarConfigSchema.default({}),
});
export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;

export const GridItemLayoutSchema = z.object({
  i: z.string().min(1),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().min(1),
  h: z.number().int().min(1),
  minW: z.number().int().min(1).optional(),
  minH: z.number().int().min(1).optional(),
  maxW: z.number().int().min(1).optional(),
  maxH: z.number().int().min(1).optional(),
});
export type GridItemLayout = z.infer<typeof GridItemLayoutSchema>;

export const BreakpointKeySchema = z.enum(['lg', 'md', 'sm', 'xs']);
export type BreakpointKey = z.infer<typeof BreakpointKeySchema>;

export const BreakpointsSchema = z.object({
  lg: z.array(GridItemLayoutSchema).default([]),
  md: z.array(GridItemLayoutSchema).default([]),
  sm: z.array(GridItemLayoutSchema).default([]),
  xs: z.array(GridItemLayoutSchema).default([]),
});
export type BreakpointsLayout = z.infer<typeof BreakpointsSchema>;

export const WidgetInstanceSchema = z.object({
  id: z.string().min(1),
  // Kept open as string so unknown/future plugins survive import & schema upgrades.
  type: z.string().min(1),
  title: z.string().max(60).optional(),
  parentGroupId: z.string().nullable().default(null),
  appearance: WidgetAppearanceSchema.default({}),
  config: z.record(z.string(), z.unknown()).default({}),
});
export type WidgetInstance = z.infer<typeof WidgetInstanceSchema>;

export const WidgetGroupSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(40).default('分组'),
  collapsed: z.boolean().default(false),
  expandedHeight: z.number().int().min(2).max(16).default(4),
  columns: z.number().int().min(1).max(6).default(2),
  widgetIds: z.array(z.string()).default([]),
});
export type WidgetGroup = z.infer<typeof WidgetGroupSchema>;

export const DesktopIconNameSchema = z.enum([
  'home',
  'heart',
  'music',
  'message',
  'briefcase',
  'gamepad',
  'shopping',
  'box',
  'code',
  'graduation',
  'book',
  'wrench',
  'thumbs-up',
  'star',
  'sparkles',
  'plane',
  'orbit',
  'grid',
  'palette',
  'leaf',
  'image',
  'award',
  'dumbbell',
  'compass',
  'send',
  'flag',
  'bookmark',
  'coffee',
]);
export type DesktopIconName = z.infer<typeof DesktopIconNameSchema>;

export const DesktopPresetKeySchema = z.enum(['home', 'dev', 'ai', 'fun']);
export type DesktopPresetKey = z.infer<typeof DesktopPresetKeySchema>;

export const DesktopSpaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(20),
  presetKey: DesktopPresetKeySchema.optional(),
  icon: DesktopIconNameSchema.default('home'),
  widgets: z.record(z.string(), WidgetInstanceSchema).default({}),
  groups: z.record(z.string(), WidgetGroupSchema).default({}),
  layouts: BreakpointsSchema.default({}),
});
export type DesktopSpace = z.infer<typeof DesktopSpaceSchema>;

export const AppPersistedStateSchema = z.object({
  schemaVersion: z.number().int().min(1).default(CURRENT_SCHEMA_VERSION),
  locale: LocaleSchema.default('zh'),
  wallpaper: WallpaperConfigSchema.default({}),
  theme: ThemeConfigSchema.default({}),
  widgets: z.record(z.string(), WidgetInstanceSchema).default({}),
  groups: z.record(z.string(), WidgetGroupSchema).default({}),
  layouts: BreakpointsSchema.default({}),
  desktops: z.array(DesktopSpaceSchema).default([]),
  activeDesktopId: z.string().default('desktop-home'),
});
export type AppPersistedState = z.infer<typeof AppPersistedStateSchema>;

export const ExportBundleSchema = z.object({
  app: z.literal('CyberTab'),
  exportedAt: z.string(),
  embeddedWallpaperBase64: z.string().optional(),
  embeddedWallpaperMime: z.string().optional(),
  data: AppPersistedStateSchema,
});
export type ExportBundle = z.infer<typeof ExportBundleSchema>;

export interface DailyWallpaperCache {
  dateKey: string;
  imageUrl: string;
  fallbackUrl?: string;
  title: string;
  copyright: string;
  fetchedAt: number;
}
