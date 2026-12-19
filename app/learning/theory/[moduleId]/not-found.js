"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningEmptyState from "@/components/learning/LearningEmptyState";

export default function TheoryModuleNotFound() {
  const { t } = useLearningLanguage();
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 md:px-8">
      <LearningEmptyState
        icon="alert"
        title={t("learning.theory.notFoundTitle")}
        detail={t("learning.theory.notFoundDetail")}
        action={
          <Link
            href="/learning/theory"
            className="inline-flex min-h-11 items-center rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-bold text-brand-black shadow-soft transition-[background-color,transform] duration-100 hover:bg-brand-cream active:scale-[0.98] disabled:opacity-40"
          >
            {t("learning.theory.backToOverview")}
          </Link>
        }
      />
    </div>
  );
}

