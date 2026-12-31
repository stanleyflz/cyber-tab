import { z } from 'zod';

export const ShortcutIconModeSchema = z.enum(['auto', 'custom-url', 'monogram']);
export type ShortcutIconMode = z.infer<typeof ShortcutIconModeSchema>;

export const ShortcutShapeSchema = z.enum(['squircle', 'circle', 'tech-cut']);
export type ShortcutShape = z.infer<typeof ShortcutShapeSchema>;

export const ShortcutSizeSchema = z.enum(['sm', 'md', 'lg']);
export type ShortcutSize = z.infer<typeof ShortcutSizeSchema>;

export const ShortcutThemePresetSchema = z.enum(['glass-tile', 'compact-pill', 'neon-emblem']);
export type ShortcutThemePreset = z.infer<typeof ShortcutThemePresetSchema>;

export const SHORTCUT_COLOR_PRESETS = [
  { hex: '#0ea5e9', key: 'sky' },
  { hex: '#22d3ee', key: 'cyan' },
  { hex: '#6366f1', key: 'indigo' },
  { hex: '#8b5cf6', key: 'violet' },
  { hex: '#ec4899', key: 'pink' },
  { hex: '#f43f5e', key: 'rose' },
  { hex: '#f59e0b', key: 'amber' },
  { hex: '#10b981', key: 'emerald' },
  { hex: '#14b8a6', key: 'teal' },
  { hex: '#475569', key: 'slate' },
] as const;

export const SHORTCUT_TEXT_COLOR_PRESETS = [
  { hex: '#ffffff', key: 'white' },
  { hex: '#0f172a', key: 'ink' },
  { hex: '#fef08a', key: 'lemon' },
  { hex: '#7dd3fc', key: 'sky' },
  { hex: '#6ee7b7', key: 'mint' },
  { hex: '#fda4af', key: 'blush' },
  { hex: '#ddd6fe', key: 'lavender' },
  { hex: '#fdba74', key: 'peach' },
] as const;

export const ShortcutConfigSchema = z.object({
  name: z.string().min(1).max(32).default('GitHub'),
  url: z.string().min(1).default('https://github.com'),
  iconMode: ShortcutIconModeSchema.default('auto'),
  customIconUrl: z.string().default(''),
  iconText: z.string().max(6).default(''),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#ffffff'),
  bgColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#38bdf8'),
  iconSize: ShortcutSizeSchema.default('md'),
  iconOpacity: z.number().min(20).max(100).default(92),
  tintLogoBackground: z.boolean().default(false),
  iconShape: ShortcutShapeSchema.default('squircle'),
  themePreset: ShortcutThemePresetSchema.default('glass-tile'),
  showTitle: z.boolean().default(true),
  openInNewTab: z.boolean().default(false),
});

export type ShortcutConfig = z.infer<typeof ShortcutConfigSchema>;

export const DEFAULT_SHORTCUT_CONFIG: ShortcutConfig = {
  name: 'GitHub',
  url: 'https://github.com',
  iconMode: 'auto',
  customIconUrl: '',
  iconText: '',
  textColor: '#ffffff',
  bgColor: '#0ea5e9',
  iconSize: 'md',
  iconOpacity: 92,
  tintLogoBackground: false,
  iconShape: 'squircle',
  themePreset: 'glass-tile',
  showTitle: true,
  openInNewTab: false,
};
