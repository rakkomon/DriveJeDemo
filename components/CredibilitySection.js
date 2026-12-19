"use client";

import { useLanguage } from "@/lib/LanguageContext";

export default function CredibilitySection() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-paper px-6 py-12 md:px-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-neutral-500">
          {t("credibility.eyebrow")}
        </span>
        <p className="font-display text-2xl font-extrabold tracking-tight">
          {t("credibility.title")}
        </p>
        <p className="text-sm text-neutral-600">{t("credibility.detail")}</p>
      </div>
    </section>
  );
}
