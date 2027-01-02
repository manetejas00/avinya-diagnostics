'use client';

import * as React from 'react';
import { LANGS, type Lang } from '@/lib/i18n';

type Ctx = { lang: Lang; setLang: (lang: Lang) => void };
const LanguageContext = React.createContext<Ctx>({ lang: 'en', setLang: () => {} });

const STORAGE_KEY = 'avinya-lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>('en');

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'mr') setLangState(saved);
  }, []);

  const setLang = React.useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next === 'mr' ? 'mr' : next === 'hi' ? 'hi' : 'en';
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = lang === 'mr' ? 'mr' : lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return React.useContext(LanguageContext);
}

export function LanguageToggle({ className = '', showLabels = false }: { className?: string; showLabels?: boolean }) {
  const { lang, setLang } = useLanguage();
  return (
    <div className={`inline-flex items-center gap-1 rounded-[10px] border border-line bg-white p-1 ${className}`} aria-label="Language / भाषा / भाषा निवडा">
      {LANGS.map((item) => {
        const active = item.id === lang;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setLang(item.id)}
            aria-pressed={active}
            className={`min-h-9 rounded-[8px] px-2.5 text-[0.78rem] font-bold transition-colors ${active ? 'bg-teal-700 text-white' : 'text-navy-900 hover:bg-paper-100'}`}
            title={item.label}
          >
            {showLabels ? item.label : item.short}
          </button>
        );
      })}
    </div>
  );
}
