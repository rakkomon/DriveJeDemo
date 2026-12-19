"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { LanguageButton } from "../LanguageToggle";

export default function LearningLanguageToggle() {
  const { language, setLanguage, t } = useLearningLanguage();

  return (
    <LanguageButton
      language={language}
      onClick={() => setLanguage(language === "en" ? "bm" : "en")}
      ariaLabel={t("language.toggle")}
    />
  );
}
