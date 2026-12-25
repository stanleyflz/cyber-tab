import { CalendarDays } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { CalendarSettings } from './CalendarSettings';
import { CalendarWidget } from './CalendarWidget';
import { DEFAULT_CALENDAR_CONFIG, type CalendarConfig, CalendarConfigSchema } from './schema';

export const calendarWidgetDefinition = defineWidget<CalendarConfig>({
  type: 'calendar',
  version: '1.0.0',
  order: 15,
  name: 'Calendar',
  description: 'Interactive monthly calendar and daily tear-off date card.',
  meta: {
    zh: {
      name: '日历',
      description: '支持月历网格翻页与极简今日日历牌自适应切换，高亮今日与周末。',
    },
    en: {
      name: 'Calendar',
      description:
        'Clean monthly calendar grid and compact daily tear-off card with week-start options.',
    },
  },
  category: 'time',
  icon: CalendarDays,
  surface: 'card',
  defaultSize: { w: 4, h: 3 },
  mobileSize: { w: 4, h: 3 },
  minSize: { w: 2, h: 2 },
  maxSize: { w: 6, h: 5 },
  configSchema: CalendarConfigSchema,
  defaultConfig: DEFAULT_CALENDAR_CONFIG,
  Component: CalendarWidget,
  ConfigPanel: CalendarSettings,
});

export default calendarWidgetDefinition;
