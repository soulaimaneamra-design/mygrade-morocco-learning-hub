/**
 * Language context and useLanguage hook for multi-language support.
 * Supports: Arabic (ar), French (fr), English (en)
 * Direction: Arabic is RTL, French/English are LTR
 * Language is persisted in localStorage and user profile.
 */

import { createContext, useContext, useEffect, useState } from "react";

import { translations } from "@/i18n/translations";

export type Language = "ar" | "fr" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  direction: "rtl" | "ltr";
  dir: string;
  lang: string;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

/**
 * Translates a key using the translations dictionary.
 * Falls back to the key itself if not found.
 */
function translate(key: string, lang: Language): string {
  const keys = key.split(".");
  let dict: unknown = translations;
  
  dict = (dict as Record<Language, unknown>)[lang];
  if (!dict || typeof dict !== "object") return key;
  
  for (const k of keys) {
    const current = dict as Record<string, unknown>;
    if (current[k] === undefined) return key;
    dict = current[k];
  }
  
  return typeof dict === "string" ? dict : key;
}

/**
 * Gets the translated string for the given key and language.
 */
function useTranslation(key: string, lang: Language): string {
  return translate(key, lang);
}

/**
 * Language provider that handles direction, persistence, and language switching.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    // SSR renders on the server (no localStorage): default to Arabic there,
    // then sync from the device preference after mount (effect below).
    if (typeof window === "undefined") return "ar";
    try {
      const saved = window.localStorage.getItem("mygrade-language");
      if (saved === "ar" || saved === "fr" || saved === "en") {
        return saved;
      }
    } catch {
      // storage unavailable: fall through to the Arabic default
    }
    return "ar"; // Default to Arabic
  });

  // Initialize direction and lang on mount based on selected language
  useEffect(() => {
    const dir: "rtl" | "ltr" = language === "ar" ? "rtl" : "ltr";
    const lang: string = language;
    
    // Apply to document element
    const htmlElement = document.documentElement;
    htmlElement.dir = dir;
    htmlElement.lang = lang;
    
    // Save to localStorage
    localStorage.setItem("mygrade-language", language);
    localStorage.setItem("mygrade-dir", dir);
    
    // Also update the lang attribute
    htmlElement.setAttribute("lang", lang);
    htmlElement.setAttribute("dir", dir);
  }, [language]);

  const direction: "rtl" | "ltr" = language === "ar" ? "rtl" : "ltr";
  const dir: string = direction;

  const value: LanguageContextType = {
    language,
    setLanguage: setLanguageState,
    direction,
    dir,
    lang: language,
    t: (key: string) => translate(key, language),
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/**
 * Hook to access the language context.
 * Provides the current language, direction, and setter functions.
 */
export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

export { LanguageContext, useTranslation };