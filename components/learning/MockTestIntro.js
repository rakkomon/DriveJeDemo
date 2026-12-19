"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningEmptyState from "./LearningEmptyState";
import LearningIcon from "./LearningIcon";
import LearningPageHeading from "./LearningPageHeading";

export default function MockTestIntro() {
  const { t } = useLearningLanguage();
  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-12">
      <Link
        href="/learning"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-learning-text-muted hover:text-learning-text"
      >
        <LearningIcon name="arrowLeft" size={18} />
        {t("learning.common.back")}
      </Link>
      <div className="mt-5">
        <LearningPageHeading
          eyebrow={t("common.comingSoon")}
          title={t("learning.mock.title")}
          description={t("learning.mock.description")}
        />
      </div>
      <aside className="mt-7 rounded-[20px] border border-learning-border bg-white p-4 text-sm leading-6 text-learning-text-muted">
        {t("learning.mock.sessionNotice")}
      </aside>
      <div className="mt-5">
        <LearningEmptyState
          icon="target"
          title={t("learning.mock.emptyTitle")}
          detail={t("learning.mock.emptyDetail")}
        />
      </div>
    </div>
  );
}

