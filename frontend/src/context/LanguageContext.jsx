import { createContext, useContext, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('kc_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const setLang = (next) => {
    const valid = TRANSLATIONS[next] ? next : 'en';
    setLangState(valid);
    localStorage.setItem('kc_lang', valid);
  };

  const value = useMemo(() => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const t = (path, fallback = '') => {
      const parts = path.split('.');
      let cur = dict;
      for (const p of parts) {
        if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
          cur = cur[p];
        } else {
          cur = null;
          break;
        }
      }
      return cur ?? fallback ?? path;
    };
    return { lang, setLang, t, isHindi: lang === 'hi' };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
