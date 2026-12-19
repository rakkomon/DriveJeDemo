"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_LANGUAGE, readStoredLanguage, writeStoredLanguage } from "./languagePreference";

// The one language state for the whole site. Marketing, the Learning Hub and the learner app each keep their own
// dictionary, but they all read and write this state, so switching language in one section is never lost when
// navigating to another.
const SiteLanguageContext = createContext(null);

export function SiteLanguageProvider({ children, initialLanguage = DEFAULT_LANGUAGE }) {
  const [language, setLanguageState] = useState(initialLanguage);
  const [preferenceLoaded, setPreferenceLoaded] = useState(false);

  useEffect(() => {
    const savedLanguage = readStoredLanguage();
    if (savedLanguage) {
      setLanguageState(savedLanguage);
    }
    setPreferenceLoaded(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    if (!preferenceLoaded) return;
    writeStoredLanguage(language);
  }, [language, preferenceLoaded]);

  function setLanguage(nextLanguage) {
    if (nextLanguage === "en" || nextLanguage === "bm") {
      setLanguageState(nextLanguage);
    }
  }

  function toggleLanguage() {
    setLanguageState((previous) => (previous === "en" ? "bm" : "en"));
  }

  return (
    <SiteLanguageContext.Provider value={{ language, setLanguage, toggleLanguage }}>
      {children}
    </SiteLanguageContext.Provider>
  );
}

// Section providers wrap themselves in this so they share the site state when one exists (the root layout
// provides it) and still work standalone, e.g. when a test renders a single section.
export function EnsureSiteLanguage({ children, initialLanguage }) {
  const existing = useContext(SiteLanguageContext);
  if (existing) return children;
  return <SiteLanguageProvider initialLanguage={initialLanguage}>{children}</SiteLanguageProvider>;
}

export function useSiteLanguage() {
  const context = useContext(SiteLanguageContext);
  if (!context) {
    throw new Error("useSiteLanguage must be used within a SiteLanguageProvider");
  }
  return context;
}

export function interpolate(value, variables = {}) {
  return Object.entries(variables).reduce(
    (translated, [name, replacement]) => translated.replaceAll(`{${name}}`, String(replacement)),
    value
  );
}
