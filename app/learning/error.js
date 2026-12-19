"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningEmptyState from "@/components/learning/LearningEmptyState";

export default function LearningError({ reset }) {
  const { t } = useLearningLanguage();
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 md:px-8">
      <LearningEmptyState
        icon="alert"
        title={t("learning.error.title")}
        detail={t("learning.error.detail")}
        action={
          <button type="button" onClick={reset} className="min-h-11 rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-bold text-brand-black shadow-soft transition-[background-color,transform] duration-100 hover:bg-brand-cream active:scale-[0.98] disabled:opacity-40">
            {t("learning.error.retry")}
          </button>
        }
      />
    </div>
  );
}

