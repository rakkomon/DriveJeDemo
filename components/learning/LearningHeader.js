"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { AudienceTabsBar } from "../AudienceTabs";
import LearningLanguageToggle from "./LearningLanguageToggle";

export default function LearningHeader() {
  const { t } = useLearningLanguage();

  return <div className="contents [&_header_button]:min-h-11 [&_header_a]:min-h-11"><AudienceTabsBar learning t={t} languageControl={<LearningLanguageToggle />} /></div>;
}
