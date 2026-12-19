"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getApprovedColourActivities } from "@/lib/learning/learningContentService";
import LearningEmptyState from "./LearningEmptyState";
import LearningIcon from "./LearningIcon";
import LearningPageHeading from "./LearningPageHeading";
import ColourRecognitionActivity from "./ColourRecognitionActivity";

export default function ColourRecognitionIntro() {
  const { t } = useLearningLanguage();
  const activities = getApprovedColourActivities();

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-12">
      <Link href="/learning" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-learning-text-muted hover:text-learning-text">
        <LearningIcon name="arrowLeft" size={18} />
        {t("learning.common.back")}
      </Link>
      <div className="mt-5">
        <LearningPageHeading
          eyebrow={t("learning.colour.subtitle")}
          title={t("learning.colour.title")}
          description={t("learning.colour.description")}
        />
      </div>

      <aside className="mt-8 rounded-[24px] border border-amber-200 bg-amber-50 p-5 md:p-6" aria-labelledby="colour-disclaimer-title">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-yellow">
            <LearningIcon name="alert" size={20} />
          </div>
          <div>
            <h2 id="colour-disclaimer-title" className="font-display text-lg font-extrabold text-learning-text">
              {t("learning.colour.disclaimerTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-learning-text-muted">
              {t("learning.colour.disclaimer")}
            </p>
          </div>
        </div>
      </aside>

      <section className="mt-6" aria-label={t("learning.colour.title")}>
        {activities.length === 0 ? (
          <LearningEmptyState
            icon="colour"
            title={t("learning.colour.emptyTitle")}
            detail={t("learning.colour.emptyDetail")}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {activities.map((activity) => (
              <ColourRecognitionActivity key={activity.id} activity={activity} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
