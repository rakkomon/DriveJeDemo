"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getTheoryModules } from "@/lib/learning/learningContentService";
import LearningIcon from "./LearningIcon";
import LearningPageHeading from "./LearningPageHeading";
import TheoryModuleCard from "./TheoryModuleCard";

export default function TheoryOverview() {
  const { t } = useLearningLanguage();
  const modules = getTheoryModules();

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
      <Link
        href="/learning"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-learning-text-muted hover:text-learning-text"
      >
        <LearningIcon name="arrowLeft" size={18} />
        {t("learning.common.back")}
      </Link>
      <div className="mt-5">
        <LearningPageHeading
          eyebrow={t("learning.theory.eyebrow")}
          title={t("notes.title")}
          description={t("notes.description")}
        />
      </div>
      <section className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label={t("learning.theory.title")}>
        {modules.map((module) => (
          <TheoryModuleCard key={module.id} module={module} />
        ))}
      </section>
    </div>
  );
}
