"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import RoadSignViewer from "./RoadSignViewer";

export default function RoadSignCard({ sign, showMeaning = true }) {
  const { language, t } = useLearningLanguage();
  const name = language === "bm" ? sign.officialNameBM : sign.officialNameEN;
  const meaning = language === "bm" ? sign.officialMeaningBM : sign.officialMeaningEN;

  return (
    <article className="rounded-[24px] border border-learning-border bg-white p-5 shadow-[0_2px_12px_rgba(17,24,39,0.05)]">
      <RoadSignViewer sign={sign} />
      <h2 className="mt-5 font-display text-xl font-extrabold text-learning-text">{name}</h2>
      {showMeaning && (
        <div className="mt-3 rounded-2xl bg-brand-yellow-lighter p-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-learning-text-muted">
            {t("learning.roadSigns.studyMeaning")}
          </p>
          <p className="mt-1 text-sm leading-6 text-learning-text">{meaning}</p>
        </div>
      )}
    </article>
  );
}

