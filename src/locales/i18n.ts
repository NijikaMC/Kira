import { computed, ref } from 'vue';
import en from './en';
import zhCN, { type Messages } from './zh-CN';
import { readPreference, writePreference } from '../preferences';

type Locale = 'zh-CN' | 'en';
export type TextKey = { [K in keyof Messages]: Messages[K] extends string ? K : never }[keyof Messages];

const catalogs: Record<Locale, Messages> = { 'zh-CN': zhCN, en };

const localeStorageKey = 'kira-locale';

function preferredLocale(): Locale {
  const saved = readPreference(localeStorageKey);
  if (saved === 'zh-CN' || saved === 'en') return saved;
  for (const language of navigator.languages) {
    const base = language.toLowerCase().split('-', 1)[0];
    if (base === 'zh') return 'zh-CN';
    if (base === 'en') return 'en';
  }
  return 'zh-CN';
}

export const locale = ref(preferredLocale());
export const messages = computed(() => catalogs[locale.value]);

export function setLocale(value: Locale) {
  locale.value = value;
  writePreference(localeStorageKey, value);
}
