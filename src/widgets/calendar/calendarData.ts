import { getLunarDate, getLunarFestivals, getSolarTerms } from 'chinese-days';
import { Solar } from 'lunar-javascript';
import { getHolidayInfo, type HolidayInfo } from './holidayRepository';

export interface CalendarDayInfo {
  dateKey: string;
  lunarText: string;
  lunarFullText: string;
  lunarMonth: number;
  lunarDay: number;
  zodiac: string;
  ganZhi: string;
  traditionalFestivals: string[];
  solarTerm: string | null;
  holiday: HolidayInfo;
  yi: string[];
  ji: string[];
}

export interface CalendarDisplayOptions {
  showLunar: boolean;
  showTraditionalFestivals: boolean;
  showSolarTerms: boolean;
  showHolidays: boolean;
}

const NAME_TRANSLATIONS: Record<string, string> = {
  元旦: "New Year's Day",
  春节: 'Spring Festival',
  元宵节: 'Lantern Festival',
  清明节: 'Qingming Festival',
  劳动节: 'Labour Day',
  端午节: 'Dragon Boat Festival',
  七夕节: 'Qixi Festival',
  中元节: 'Zhongyuan Festival',
  中秋节: 'Mid-Autumn Festival',
  重阳节: 'Double Ninth Festival',
  腊八节: 'Laba Festival',
  除夕: "Chinese New Year's Eve",
  国庆节: 'National Day',
  立春: 'Beginning of Spring',
  雨水: 'Rain Water',
  惊蛰: 'Awakening of Insects',
  春分: 'Spring Equinox',
  谷雨: 'Grain Rain',
  立夏: 'Beginning of Summer',
  小满: 'Grain Buds',
  芒种: 'Grain in Ear',
  夏至: 'Summer Solstice',
  小暑: 'Minor Heat',
  大暑: 'Major Heat',
  立秋: 'Beginning of Autumn',
  处暑: 'End of Heat',
  白露: 'White Dew',
  秋分: 'Autumn Equinox',
  寒露: 'Cold Dew',
  霜降: "Frost's Descent",
  立冬: 'Beginning of Winter',
  小雪: 'Minor Snow',
  大雪: 'Major Snow',
  冬至: 'Winter Solstice',
  小寒: 'Minor Cold',
  大寒: 'Major Cold',
};

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function localizeCalendarName(name: string, locale: 'zh' | 'en'): string {
  if (locale === 'zh') return name;
  const translated = NAME_TRANSLATIONS[name];
  if (translated) return translated;
  if (name.includes('调休') || name.includes('补班')) return 'Adjusted workday';
  if (name.includes('假期')) {
    const holidayName = Object.entries(NAME_TRANSLATIONS).find(([key]) => name.includes(key));
    return holidayName ? `${holidayName[1]} Holiday` : 'Public Holiday';
  }
  return name;
}

export function getCalendarDayInfo(date: Date, includeAlmanac = true): CalendarDayInfo {
  const dateKey = toLocalDateKey(date);
  const lunar = getLunarDate(dateKey);
  const traditionalFestivals = getLunarFestivals(dateKey, dateKey).flatMap((item) => item.name);
  const solarTerm = getSolarTerms(dateKey, dateKey)[0]?.name ?? null;
  let yi: string[] = [];
  let ji: string[] = [];
  if (includeAlmanac) {
    const almanac = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate()).getLunar();
    yi = almanac.getDayYi().slice(0, 6);
    ji = almanac.getDayJi().slice(0, 6);
  }

  return {
    dateKey,
    lunarText: lunar.lunarDay === 1 ? lunar.lunarMonCN : lunar.lunarDayCN,
    lunarFullText: `${lunar.lunarMonCN}${lunar.lunarDayCN}`,
    lunarMonth: lunar.lunarMon,
    lunarDay: lunar.lunarDay,
    zodiac: lunar.zodiac,
    ganZhi: lunar.dayCyl,
    traditionalFestivals,
    solarTerm,
    holiday: getHolidayInfo(date, dateKey),
    yi,
    ji,
  };
}

export function getPrimaryCalendarLabel(
  info: CalendarDayInfo,
  options: CalendarDisplayOptions,
): string {
  if (options.showHolidays && info.holiday.name) return info.holiday.name;
  if (options.showTraditionalFestivals && info.traditionalFestivals.length > 0) {
    return info.traditionalFestivals[0];
  }
  if (options.showSolarTerms && info.solarTerm) return info.solarTerm;
  if (options.showLunar) return info.lunarText;
  return '';
}
