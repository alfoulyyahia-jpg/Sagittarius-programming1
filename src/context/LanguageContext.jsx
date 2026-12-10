import React, { createContext, useContext, useState, useEffect } from 'react';
import translations from '@/lib/translations';
import learningStrings from '@/lib/learning-i18n';

const LanguageContext = createContext();

// Local app locales mapped to valid BCP-47 tags — browsers pick their Arabic
// font stack from this attribute, so an invalid tag breaks the glyphs.
const HTML_LANG = {
  en: 'en',
  ar: 'ar',
  eg: 'ar-EG',
  de: 'de',
  fr: 'fr',
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('codeegy_lang') || 'en');

  const t = (key) =>
    translations[lang]?.[key] ||
    learningStrings[lang]?.[key] ||
    translations.en[key] ||
    learningStrings.en[key] ||
    key;
  const dir = translations[lang]?.dir || 'ltr';

  useEffect(() => {
    localStorage.setItem('codeegy_lang', lang);
    document.documentElement.dir = dir;
    document.documentElement.lang = HTML_LANG[lang] || 'en';
  }, [lang, dir]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);