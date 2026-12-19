"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getLocalizedModule } from "@/lib/learning/learningContentService";
import LearningIcon from "./LearningIcon";
import LearningStatusBadge from "./LearningStatusBadge";

export default function TheoryModuleCard({ module }) {
  const { language, t } = useLearningLanguage();
  const localized = getLocalizedModule(module, language);

  return (
    <article className="flex h-full flex-col rounded-[24px] border border-black/10 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <span className="rounded-xl bg-brand-yellow px-3 py-1.5 text-xs font-extrabold text-learning-text">
          {t("learning.theory.chapter", { number: module.chapterNumber })} · {module.id}
        </span>
        <LearningStatusBadge status="preview" />
      </div>
      <h2 className="mt-5 font-display text-lg font-extrabold leading-7 text-learning-text">
        {localized.displayTitle}
      </h2>
      <p className="mt-3 flex-1 text-sm leading-6 text-learning-text-muted">
        {t("notes.card")}
      </p>
      <Link
        href={`/learning/theory/${module.id}`}
        className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold transition-[background-color,transform] duration-100 hover:bg-brand-yellow active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
      >
        {t("notes.open")}
        <LearningIcon name="arrowRight" size={18} />
      </Link>
    </article>
  );
}
