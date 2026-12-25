"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Locale = "en" | "bm" | "ta";

const STORAGE_KEY = "barbers_lang";

interface LanguageContextValue {
  lang: Locale;
  setLang: (next: Locale) => void;
  toggleLang: () => void;
  t: (en: string, bm: string, ta?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
});

function toHtmlLang(locale: Locale): string {
  if (locale === "bm") return "ms";
  if (locale === "ta") return "ta";
  return "en";
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Locale>("en");

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "bm" || saved === "en" || saved === "ta") {
          setLangState(saved);
          document.documentElement.lang = toHtmlLang(saved);
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, []);

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = toHtmlLang(next);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "bm" : lang === "bm" ? "ta" : "en");
  }, [lang, setLang]);

  const t = useCallback(
    (en: string, bm: string, ta?: string) =>
      lang === "ta" ? (ta ?? en) : lang === "bm" ? bm : en,
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
