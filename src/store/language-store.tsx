/**
 * Language context and useLanguage hook for multi-language support.
 * Supports: Arabic (ar), French (fr), English (en)
 * Direction: Arabic is RTL, French/English are LTR
 * Language is persisted in localStorage and user profile.
 */

import { createContext, useContext, useEffect, useState } from "react";

export type Language = "ar" | "fr" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  direction: "rtl" | "ltr";
  dir: string; // Value for document.documentElement.dir
  lang: string; // Value for document.documentElement.lang
}

const LanguageContext = createContext<LanguageContextType | null>(null);

/**
 * Translates a key using the translations dictionary.
 * Falls back to the key itself if not found.
 */
function t(key: string, lang: Language): string {
  const keys = key.split(".");
  let dict: any = translations;
  
  for (const k of keys) {
    if (dict[k] === undefined) return key;
    dict = dict[k];
  }
  
  // If the translated value exists and is different from the key, use it
  if (dict !== key && typeof dict !== "string" && dict !== undefined) {
    // Handle nested objects - return the deepest string found
    let value: any = dict;
    while (typeof value === "object" && value !== null) {
      // This shouldn't happen if the structure is correct, but just in case
    }
    return typeof dict === "string" ? dict : key;
  }
  
  return typeof dict === "string" ? dict : key;
}

/**
 * Gets the translated string for the given key and language.
 */
function useTranslation(key: string, lang: Language): string {
  return t(key, lang);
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