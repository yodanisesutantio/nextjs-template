"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { SITE, wedding } from "@/data/site";
import {
  text as translate,
  type Language,
  type Message,
} from "@/core/lib/i18n";
import { date as formatDate } from "@/core/lib/derive";

const LanguageContext = createContext<{
  language: Language;
  choose: (value: Language) => void;
} | null>(null);
const key = "small-town-language";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(SITE.language);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(key);
        if (saved === "id" || saved === "en") setLanguage(saved);
      } catch {
        /* Browser storage is optional. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = [
      wedding.names,
      translate("Wedding Invitation", language),
      wedding.date,
    ].join(" · ");
  }, [language]);
  function choose(value: Language) {
    setLanguage(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Keep the current selection in memory. */
    }
  }
  return (
    <LanguageContext.Provider value={{ language, choose }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw Error("LanguageProvider is required");
  const { language } = ctx;
  const locale = language === "id" ? "id-ID" : "en-GB";
  return {
    ...ctx,
    locale,
    text: (key: Message) => translate(key, language),
    date: (options: Intl.DateTimeFormatOptions, day?: string) =>
      formatDate(options, day, locale),
    copy: (source: string) =>
      language === "id" &&
      wedding.indonesian &&
      Object.hasOwn(wedding.indonesian, source)
        ? wedding.indonesian[source]
        : source,
  };
}
