"use client";

import { useState } from "react";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";
import LessonViewer from "./LessonViewer";

export default function LessonList({ lessons }) {
  const { language, t } = useLearningLanguage();
  const [selectedIndex, setSelectedIndex] = useState(null);

  if (selectedIndex !== null) {
    return (
      <LessonViewer
        lesson={lessons[selectedIndex]}
        hasPrevious={selectedIndex > 0}
        hasNext={selectedIndex < lessons.length - 1}
        onPrevious={() => setSelectedIndex((index) => Math.max(0, index - 1))}
        onNext={() => setSelectedIndex((index) => Math.min(lessons.length - 1, index + 1))}
        onClose={() => setSelectedIndex(null)}
      />
    );
  }

  return (
    <ol className="space-y-3">
      {lessons.map((lesson, index) => (
        <li key={lesson.id}>
          <button
            type="button"
            onClick={() => setSelectedIndex(index)}
            className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-learning-border bg-white px-4 py-3 text-left hover:bg-learning-surface-muted"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-yellow text-sm font-extrabold">
              {index + 1}
            </span>
            <span className="flex-1 font-bold text-learning-text">
              {language === "bm" ? lesson.titleBM : lesson.titleEN}
            </span>
            <span className="sr-only">{t("learning.theory.openLesson")}</span>
            <LearningIcon name="arrowRight" size={18} className="text-learning-text-muted" />
          </button>
        </li>
      ))}
    </ol>
  );
}

