import { getDayDetail, getHolidaysInRange } from 'chinese-days';
import { isWeekend } from 'date-fns';

export type HolidayStatus = 'workday' | 'weekend' | 'statutory-rest' | 'adjusted-workday';

export interface HolidayInfo {
  available: boolean;
  status: HolidayStatus | null;
  name: string | null;
}

let cachedCoverageYear: number | null = null;
let cachedCoverage = false;

function normalizeHolidayName(name: string): string {
  const chineseName = name.split(',').find((part) => /[\u4e00-\u9fff]/.test(part));
  return chineseName ?? name;
}

export function hasAnnualHolidayData(year: number): boolean {
  if (cachedCoverageYear === year) return cachedCoverage;
  const dates = getHolidaysInRange(`${year}-01-01`, `${year}-01-03`, false);
  cachedCoverageYear = year;
  cachedCoverage = dates.length > 0;
  return cachedCoverage;
}

export function getHolidayInfo(date: Date, dateKey: string): HolidayInfo {
  if (!hasAnnualHolidayData(date.getFullYear())) {
    return { available: false, status: null, name: null };
  }

  const officialHoliday = getHolidaysInRange(dateKey, dateKey, false).length > 0;
  const detail = getDayDetail(dateKey);
  const weekend = isWeekend(date);
  const adjustedWorkday = weekend && detail.work && !officialHoliday;
  const status: HolidayStatus = adjustedWorkday
    ? 'adjusted-workday'
    : officialHoliday
      ? 'statutory-rest'
      : weekend
        ? 'weekend'
        : 'workday';

  return {
    available: true,
    status,
    name: officialHoliday || adjustedWorkday ? normalizeHolidayName(detail.name) : null,
  };
}
