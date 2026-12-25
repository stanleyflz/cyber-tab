import { enUS, zhCN } from 'date-fns/locale';
import { useAppStore } from '@/core/store/useAppStore';
import { en } from './en';
import { type Messages, zh } from './zh';

export type Locale = 'zh' | 'en';
export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = {
  zh,
  en,
};

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? zh;
}

export function useI18n() {
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);

  return {
    locale,
    setLocale,
    t: getMessages(locale),
    intlLocale: locale === 'zh' ? 'zh-CN' : 'en-US',
    dateFnsLocale: locale === 'zh' ? zhCN : enUS,
  };
}
