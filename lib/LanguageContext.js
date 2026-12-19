"use client";

import { createContext, useContext } from "react";
import { content } from "./content";
import { EnsureSiteLanguage, useSiteLanguage } from "./SiteLanguageContext";

const LanguageContext = createContext(null);

function MarketingLanguage({ children }) {
  const { language, toggleLanguage } = useSiteLanguage();

  function t(key) {
    return content[language][key] ?? key;
  }

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageProvider({ children, initialLanguage }) {
  return (
    <EnsureSiteLanguage initialLanguage={initialLanguage}>
      <MarketingLanguage>{children}</MarketingLanguage>
    </EnsureSiteLanguage>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
