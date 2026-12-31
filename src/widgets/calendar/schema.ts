import { z } from 'zod';

export const CalendarViewModeSchema = z.enum(['auto', 'month', 'today']);
export type CalendarViewMode = z.infer<typeof CalendarViewModeSchema>;

export const CalendarThemePresetSchema = z.enum(['clean-grid', 'paper-calendar', 'compact-ink']);
export type CalendarThemePreset = z.infer<typeof CalendarThemePresetSchema>;

export const CalendarConfigSchema = z.object({
  weekStartsOnMonday: z.boolean().default(true),
  viewMode: CalendarViewModeSchema.default('auto'),
  highlightWeekends: z.boolean().default(true),
  showLunar: z.boolean().default(true),
  showTraditionalFestivals: z.boolean().default(true),
  showSolarTerms: z.boolean().default(true),
  showHolidays: z.boolean().default(true),
  showAlmanac: z.boolean().default(true),
  themePreset: CalendarThemePresetSchema.default('clean-grid'),
});

export type CalendarConfig = z.infer<typeof CalendarConfigSchema>;

export const DEFAULT_CALENDAR_CONFIG: CalendarConfig = {
  weekStartsOnMonday: true,
  viewMode: 'auto',
  highlightWeekends: true,
  showLunar: true,
  showTraditionalFestivals: true,
  showSolarTerms: true,
  showHolidays: true,
  showAlmanac: true,
  themePreset: 'clean-grid',
};
