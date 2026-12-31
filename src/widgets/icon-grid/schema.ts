import { z } from 'zod';
import {
  ShortcutIconModeSchema,
  ShortcutShapeSchema,
  ShortcutSizeSchema,
} from '@/widgets/shortcut/schema';

export const IconEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(32),
  url: z.string().min(1),
  iconMode: ShortcutIconModeSchema.default('auto'),
  customIconUrl: z.string().default(''),
  iconText: z.string().max(6).optional(),
  textColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  bgColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#38bdf8'),
  tintLogoBackground: z.boolean().default(false),
});
export type IconEntry = z.infer<typeof IconEntrySchema>;

export const IconGridConfigSchema = z.object({
  items: z.array(IconEntrySchema).default([]),
  iconSize: ShortcutSizeSchema.default('md'),
  iconShape: ShortcutShapeSchema.default('squircle'),
  iconOpacity: z.number().min(20).max(100).default(92),
  showDockGlass: z.boolean().default(true),
  dockOpacity: z.number().min(0).max(80).default(32),
  showTitles: z.boolean().default(true),
  showAddButton: z.boolean().default(true),
  openInNewTab: z.boolean().default(false),
});
export type IconGridConfig = z.infer<typeof IconGridConfigSchema>;

export const DEFAULT_ICON_GRID_CONFIG: IconGridConfig = {
  items: [
    {
      id: 'icon-github',
      name: 'GitHub',
      url: 'https://github.com',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#334155',
      tintLogoBackground: false,
    },
    {
      id: 'icon-mdn',
      name: 'MDN',
      url: 'https://developer.mozilla.org',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#6366f1',
      tintLogoBackground: false,
    },
  ],
  iconSize: 'md',
  iconShape: 'squircle',
  iconOpacity: 92,
  showDockGlass: true,
  dockOpacity: 32,
  showTitles: true,
  showAddButton: true,
  openInNewTab: false,
};
