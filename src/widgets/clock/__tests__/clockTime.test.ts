import { describe, expect, it } from 'vitest';
import {
  getClockSnapshot,
  getDayOfYearInTimeZone,
  getHandAngles,
  getNextClockDelay,
  getSafeTimeZone,
} from '../clockTime';

describe('clockTime', () => {
  it('falls back to the system time zone for invalid values', () => {
    expect(getSafeTimeZone('local')).toBeUndefined();
    expect(getSafeTimeZone('Not/A_Real_Zone')).toBeUndefined();
    expect(getSafeTimeZone('Asia/Shanghai')).toBe('Asia/Shanghai');
  });

  it('calculates the day of year in the target time zone', () => {
    const now = new Date('2024-01-01T00:30:00.000Z');
    expect(getDayOfYearInTimeZone(now, 'Asia/Shanghai')).toBe(1);
    expect(getDayOfYearInTimeZone(now, 'America/New_York')).toBe(365);

    const snapshot = getClockSnapshot(now, 'America/New_York', 'en-US', true);
    expect(snapshot.dayOfYear).toBe(365);
    expect(snapshot.hours).toBe('19');
  });

  it('aligns refresh delays to the next second or minute', () => {
    expect(getNextClockDelay(new Date('2024-01-01T00:00:10.250Z'), true)).toBe(750);
    expect(getNextClockDelay(new Date('2024-01-01T00:00:10.250Z'), false)).toBe(49_750);
    expect(getNextClockDelay(new Date('2024-01-01T00:00:59.999Z'), true)).toBe(1);
  });

  it('computes smooth analog hand angles', () => {
    expect(getHandAngles(3, 0, 0)).toEqual({ hour: 90, minute: 0, second: 0 });
    expect(getHandAngles(12, 30, 30)).toEqual({ hour: 15.25, minute: 183, second: 180 });
  });
});
