import { z } from 'zod';

export const CalendarViewModeSchema = z.enum(['auto', 'month', 'today']);
export type CalendarViewMode = z.infer<typeof CalendarViewModeSchema>;

export const CalendarConfigSchema = z.object({
  weekStartsOnMonday: z.boolean().default(true),
  viewMode: CalendarViewModeSchema.default('auto'),
  highlightWeekends: z.boolean().default(true),
});

export type CalendarConfig = z.infer<typeof CalendarConfigSchema>;

export const DEFAULT_CALENDAR_CONFIG: CalendarConfig = {
  weekStartsOnMonday: true,
  viewMode: 'auto',
  highlightWeekends: true,
};
