// Language helpers for authored curriculum content.
// Content is authored in English and Arabic; Egyptian Arabic reuses the Arabic
// teaching text, and de/fr fall back to English with a visible notice instead of
// silently showing untranslated material as if it were localised.

export const CONTENT_LOCALES = ['en', 'ar', 'eg', 'de', 'fr'];

export function pick(value, lang = 'en') {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value;
  if (lang === 'eg') return value.eg ?? value.ar ?? value.en ?? '';
  return value[lang] ?? value.en ?? '';
}

export function isFallback(value, lang) {
  if (!value || typeof value === 'string' || Array.isArray(value)) return false;
  if (lang === 'en') return false;
  if (lang === 'eg') return !value.ar && !value.eg;
  return !value[lang];
}

export const LANG_LABEL = {
  en: 'English',
  ar: 'العربية',
  eg: 'مصري',
  de: 'Deutsch',
  fr: 'Français',
};