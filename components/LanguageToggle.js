"use client";

import { useLanguage } from "@/lib/LanguageContext";

export default function LanguageToggle() {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <LanguageButton
      language={language}
      onClick={toggleLanguage}
      ariaLabel={t("language.toggle")}
    />
  );
}

// Presentational: the Learning Hub drives this from its own language context, so the
// label has to arrive as a prop rather than be read from LanguageContext here.
export function LanguageButton({ language, onClick, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="rounded-full border border-black/15 bg-white/50 px-3 py-2 backdrop-blur text-[11px] font-bold uppercase tracking-wide transition-colors hover:bg-brand-black hover:text-brand-yellow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue md:px-4 md:py-1.5 md:text-sm"
    >
      {language === "en" ? "BM" : "EN"}
    </button>
  );
}
