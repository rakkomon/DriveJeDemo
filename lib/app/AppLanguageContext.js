"use client";

import { createContext, useContext } from "react";
import { appTranslations } from "./appTranslations";
import { EnsureSiteLanguage, interpolate, useSiteLanguage } from "../SiteLanguageContext";

const AppLanguageContext = createContext(null);

function AppLanguage({ children }) {
  const { language, setLanguage, toggleLanguage } = useSiteLanguage();

  function t(key, variables = {}) {
    return interpolate(appTranslations[language][key] ?? key, variables);
  }

  return (
    <AppLanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </AppLanguageContext.Provider>
  );
}

export function AppLanguageProvider({ children, initialLanguage }) {
  return (
    <EnsureSiteLanguage initialLanguage={initialLanguage}>
      <AppLanguage>{children}</AppLanguage>
    </EnsureSiteLanguage>
  );
}

export function useAppLanguage() {
  const context = useContext(AppLanguageContext);
  if (!context) {
    throw new Error("useAppLanguage must be used within an AppLanguageProvider");
  }
  return context;
}
