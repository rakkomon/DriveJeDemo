"use client";

import { useLanguage } from "@/lib/LanguageContext";

export default function SchoolsIntro() {
  const { t } = useLanguage();

  return (
    <>
      <span className="inline-flex items-center rounded-full bg-brand-black px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-yellow">
        {t("schools.eyebrow")}
      </span>
      <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
        {t("schools.title")}
      </h1>
      <p className="mt-4 max-w-xl text-lg text-neutral-700">{t("schools.subtitle")}</p>
    </>
  );
}
