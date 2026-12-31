import { CalendarDays } from 'lucide-react';
import { defineWidget } from '@/core/registry';
import { CalendarSettings } from './CalendarSettings';
import { CalendarWidget } from './CalendarWidget';
import { DEFAULT_CALENDAR_CONFIG, type CalendarConfig, CalendarConfigSchema } from './schema';

export const calendarWidgetDefinition = defineWidget<CalendarConfig>({
  type: 'calendar',
  version: '1.1.0',
  order: 15,
  name: 'Calendar',
  description: 'Interactive monthly calendar and daily tear-off date card.',
  meta: {
    zh: {
      name: '日历',
      description: '支持农历、传统节日、节气、法定假日调休与黄历参考，提供三种样式和选日详情。',
    },
    en: {
      name: 'Calendar',
      description:
        'Three calendar themes with lunar dates, festivals, solar terms, public holidays, and daily details.',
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
