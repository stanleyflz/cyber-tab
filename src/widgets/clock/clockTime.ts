export interface ClockSnapshot {
  hours: string;
  minutes: string;
  seconds: string;
  dayPeriod: string;
  dateText: string;
  dayProgress: number;
  dayOfYear: number;
  hour24: number;
  minute: number;
  second: number;
}

export function getSafeTimeZone(timeZone: string): string | undefined {
  if (!timeZone || timeZone === 'local') return undefined;
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return timeZone;
  } catch {
    return undefined;
  }
}

function getZonedDateParts(now: Date, timeZone?: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone,
  }).formatToParts(now);
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.get('year')),
    month: Number(values.get('month')),
    day: Number(values.get('day')),
  };
}

export function getDayOfYearInTimeZone(now: Date, timeZone?: string): number {
  const { year, month, day } = getZonedDateParts(now, timeZone);
  const current = Date.UTC(year, month - 1, day);
  const yearStart = Date.UTC(year, 0, 1);
  return Math.floor((current - yearStart) / 86_400_000) + 1;
}

export function getNextClockDelay(now: Date, showSeconds: boolean): number {
  const milliseconds = now.getMilliseconds();
  if (showSeconds) return Math.max(1, 1_000 - milliseconds);
  return Math.max(1, (60 - now.getSeconds()) * 1_000 - milliseconds);
}

export function getClockSnapshot(
  now: Date,
  timeZone: string,
  locale: string,
  use24Hour: boolean,
): ClockSnapshot {
  const safeTimeZone = getSafeTimeZone(timeZone);
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: use24Hour ? 'h23' : 'h12',
    timeZone: safeTimeZone,
  });
  const parts = new Map(timeFormatter.formatToParts(now).map((part) => [part.type, part.value]));
  const h24Formatter = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: safeTimeZone,
  });
  const h24Parts = new Map(h24Formatter.formatToParts(now).map((part) => [part.type, part.value]));
  const hour24 = Number(h24Parts.get('hour') ?? 0) % 24;
  const minute = Number(h24Parts.get('minute') ?? 0);
  const second = Number(h24Parts.get('second') ?? 0);
  const dateText = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'long',
    timeZone: safeTimeZone,
  }).format(now);

  return {
    hours: parts.get('hour') ?? '00',
    minutes: parts.get('minute') ?? '00',
    seconds: parts.get('second') ?? '00',
    dayPeriod: parts.get('dayPeriod') ?? '',
    dateText,
    dayProgress: ((hour24 * 3_600 + minute * 60 + second) / 86_400) * 100,
    dayOfYear: getDayOfYearInTimeZone(now, safeTimeZone),
    hour24,
    minute,
    second,
  };
}

export function getHandAngles(hours: number, minutes: number, seconds: number) {
  const normalizedHours = hours % 12;
  return {
    hour: normalizedHours * 30 + minutes * 0.5 + seconds / 120,
    minute: minutes * 6 + seconds * 0.1,
    second: seconds * 6,
  };
}
