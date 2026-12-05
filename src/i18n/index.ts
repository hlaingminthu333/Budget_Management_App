import { en, type TranslationDict } from './en';
import { my } from './my';
import { useSettings } from '../context/SettingsContext';
import type { Language } from '../types/models';

const DICTIONARIES: Record<Language, TranslationDict> = { en, my };

export function getDictionary(lang: Language): TranslationDict {
  return DICTIONARIES[lang] ?? en;
}

/**
 * Typed i18n hook returning the active translation dictionary and language setter.
 */
export function useT() {
  const { settings, updateSettings } = useSettings();
  const lang = settings.language;

  return {
    t: getDictionary(lang),
    lang,
    setLanguage: (nextLang: Language) => updateSettings({ language: nextLang }),
  };
}
