import { describe, expect, it } from 'vitest';
import {
  getCalendarDayInfo,
  getPrimaryCalendarLabel,
  localizeCalendarName,
  toLocalDateKey,
} from '../calendarData';
import { hasAnnualHolidayData } from '../holidayRepository';

const displayOptions = {
  showLunar: true,
  showTraditionalFestivals: true,
  showSolarTerms: true,
  showHolidays: true,
};

describe('calendarData', () => {
  it('uses local calendar dates without UTC day shifts', () => {
    const date = new Date(2024, 0, 2, 23, 30);
    expect(toLocalDateKey(date)).toBe('2024-01-02');
    expect(getCalendarDayInfo(date, false).dateKey).toBe('2024-01-02');
  });

  it('resolves Spring Festival, lunar date, statutory rest, and almanac offline', () => {
    const info = getCalendarDayInfo(new Date(2024, 1, 10, 12));
    expect(info.traditionalFestivals).toContain('春节');
    expect(info.lunarFullText).toBe('正月初一');
    expect(info.holiday.status).toBe('statutory-rest');
    expect(info.holiday.name).toContain('春节');
    expect(info.yi.length).toBeGreaterThan(0);
    expect(info.ji.length).toBeGreaterThan(0);
    expect(getPrimaryCalendarLabel(info, displayOptions)).toContain('春节');
  });

  it('distinguishes weekend adjusted workdays from ordinary weekends', () => {
    const adjusted = getCalendarDayInfo(new Date(2024, 1, 18, 12), false);
    expect(adjusted.dateKey).toBe('2024-02-18');
    expect(adjusted.holiday.status).toBe('adjusted-workday');

    const weekend = getCalendarDayInfo(new Date(2024, 1, 25, 12), false);
    expect(weekend.holiday.status).toBe('weekend');
  });

  it('resolves Mid-Autumn Festival and solar terms', () => {
    const midAutumn = getCalendarDayInfo(new Date(2024, 8, 17, 12), false);
    expect(midAutumn.traditionalFestivals).toContain('中秋节');

    const spring = getCalendarDayInfo(new Date(2024, 1, 4, 12), false);
    expect(spring.solarTerm).toBe('立春');
  });

  it('marks years without official arrangements as unavailable instead of guessing', () => {
    expect(hasAnnualHolidayData(2035)).toBe(false);
    const info = getCalendarDayInfo(new Date(2035, 1, 1, 12), false);
    expect(info.holiday).toEqual({ available: false, status: null, name: null });
  });

  it('localizes common festivals, solar terms, and holiday labels', () => {
    const newYear = getCalendarDayInfo(new Date(2027, 0, 1, 12), false);
    expect(newYear.holiday.name).toBe('元旦');
    expect(localizeCalendarName(newYear.holiday.name!, 'en')).toBe("New Year's Day");
    expect(localizeCalendarName('春节', 'en')).toBe('Spring Festival');
    expect(localizeCalendarName('立春', 'en')).toBe('Beginning of Spring');
    expect(localizeCalendarName('春节调休', 'en')).toBe('Adjusted workday');
    expect(localizeCalendarName('春节', 'zh')).toBe('春节');
  });
});
