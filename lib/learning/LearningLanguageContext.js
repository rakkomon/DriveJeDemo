"use client";

import { createContext, useContext } from "react";
import { learningTranslations } from "./learningTranslations";
import { EnsureSiteLanguage, interpolate, useSiteLanguage } from "../SiteLanguageContext";

const LearningLanguageContext = createContext(null);

function LearningLanguage({ children }) {
  const { language, setLanguage } = useSiteLanguage();

  function t(key, variables = {}) {
    return interpolate(learningTranslations[language][key] ?? key, variables);
  }

  return (
    <LearningLanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LearningLanguageContext.Provider>
  );
}

export function LearningLanguageProvider({ children, initialLanguage }) {
  return (
    <EnsureSiteLanguage initialLanguage={initialLanguage}>
      <LearningLanguage>{children}</LearningLanguage>
    </EnsureSiteLanguage>
  );
}

export function useLearningLanguage() {
  const context = useContext(LearningLanguageContext);
  if (!context) {
    throw new Error("useLearningLanguage must be used within a LearningLanguageProvider");
  }
  return context;
}
