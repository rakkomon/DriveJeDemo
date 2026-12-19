"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";

export default function LearningLoading() {
  const { t } = useLearningLanguage();
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-5 py-12 md:px-8" aria-busy="true">
      <p className="sr-only" role="status">{t("learning.common.loading")}</p>
      <div className="h-4 w-28 rounded bg-neutral-200" />
      <div className="mt-6 h-12 w-64 rounded-xl bg-neutral-200" />
      <div className="mt-4 h-5 max-w-xl rounded bg-neutral-200" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-60 rounded-[24px] bg-neutral-200" />
        ))}
      </div>
    </div>
  );
}
