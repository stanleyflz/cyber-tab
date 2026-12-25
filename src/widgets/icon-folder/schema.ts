import { z } from 'zod';
import { IconEntrySchema } from '@/widgets/icon-grid/schema';
import { ShortcutShapeSchema } from '@/widgets/shortcut/schema';

export const IconFolderConfigSchema = z.object({
  title: z.string().min(1).max(24).default('常用集合'),
  items: z.array(IconEntrySchema).max(64).default([]),
  iconShape: ShortcutShapeSchema.default('squircle'),
  iconOpacity: z.number().min(20).max(100).default(92),
  showTitle: z.boolean().default(true),
  openInNewTab: z.boolean().default(false),
});

export type IconFolderConfig = z.infer<typeof IconFolderConfigSchema>;

export const DEFAULT_ICON_FOLDER_CONFIG: IconFolderConfig = {
  title: '常用集合',
  items: [
    {
      id: 'folder-github',
      name: 'GitHub',
      url: 'https://github.com',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#334155',
      tintLogoBackground: false,
    },
    {
      id: 'folder-bilibili',
      name: 'B站',
      url: 'https://www.bilibili.com',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#ec4899',
      tintLogoBackground: false,
    },
    {
      id: 'folder-zhihu',
      name: '知乎',
      url: 'https://www.zhihu.com',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#0ea5e9',
      tintLogoBackground: false,
    },
    {
      id: 'folder-mdn',
      name: 'MDN',
      url: 'https://developer.mozilla.org',
      iconMode: 'auto',
      customIconUrl: '',
      bgColor: '#6366f1',
      tintLogoBackground: false,
    },
  ],
  iconShape: 'squircle',
  iconOpacity: 92,
  showTitle: true,
  openInNewTab: false,
};
