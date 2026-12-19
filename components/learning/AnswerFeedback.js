"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";

export default function AnswerFeedback({ isCorrect, explanation, title }) {
  const { t } = useLearningLanguage();
  return (
    <div
      role="status"
      className={`rounded-2xl border p-4 ${
        isCorrect ? "border-green-200 bg-green-50" : "border-rose-200 bg-rose-50"
      }`}
    >
      <div className="flex items-center gap-2 font-extrabold text-learning-text">
        <LearningIcon name={isCorrect ? "check" : "alert"} size={19} />
        {title ?? t(isCorrect ? "learning.roadSigns.correct" : "learning.roadSigns.incorrect")}
      </div>
      {explanation && <p className="mt-2 text-sm leading-6 text-learning-text-muted">{explanation}</p>}
    </div>
  );
}
