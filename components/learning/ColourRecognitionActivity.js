"use client";

import Image from "next/image";
import { useState } from "react";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import AnswerFeedback from "./AnswerFeedback";

export default function ColourRecognitionActivity({ activity }) {
  const { language, t } = useLearningLanguage();
  const [selectedId, setSelectedId] = useState(null);
  const [result, setResult] = useState(null);
  const localized = (field) => activity[`${field}${language === "bm" ? "BM" : "EN"}`];

  function checkAnswer() {
    setResult(selectedId === activity.correctOptionId);
  }

  return (
    <article className="rounded-[24px] border border-learning-border bg-white p-5 shadow-[0_2px_12px_rgba(17,24,39,0.05)]">
      <h2 className="font-display text-xl font-extrabold text-learning-text">{localized("title")}</h2>
      <p className="mt-2 text-sm leading-6 text-learning-text-muted">{localized("instructions")}</p>
      {activity.visualAsset && (
        <div className="relative mt-5 aspect-video overflow-hidden rounded-2xl bg-learning-surface-muted">
          <Image src={activity.visualAsset} alt="" fill className="object-contain" />
        </div>
      )}
      <div className="mt-5 grid gap-3">
        {activity.options.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={result !== null}
            aria-pressed={selectedId === option.id}
            onClick={() => setSelectedId(option.id)}
            className={`min-h-12 rounded-2xl border px-4 py-3 text-left text-sm font-bold ${
              selectedId === option.id ? "border-learning-text bg-brand-yellow-lighter" : "border-learning-border"
            }`}
          >
            {language === "bm" ? option.labelBM : option.labelEN}
          </button>
        ))}
      </div>
      {result === null ? (
        <button type="button" disabled={!selectedId} onClick={checkAnswer} className="mt-4 min-h-12 w-full rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-bold text-brand-black shadow-soft transition-[background-color,transform] duration-100 hover:bg-brand-cream active:scale-[0.98] disabled:opacity-40">
          {t("learning.colour.checkAnswer")}
        </button>
      ) : (
        <div className="mt-4">
          <AnswerFeedback
            isCorrect={result}
            title={t(result ? "learning.colour.correct" : "learning.colour.incorrect")}
            explanation={localized("explanation")}
          />
        </div>
      )}
    </article>
  );
}
