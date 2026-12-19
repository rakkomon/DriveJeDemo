"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningPager from "./LearningPager";
import SourceCitation from "./SourceCitation";
import { getTheoryModuleById } from "@/lib/learning/learningContentService";

export default function LessonViewer({ lesson, hasPrevious, hasNext, onPrevious, onNext, onClose }) {
  const { language, t } = useLearningLanguage();
  const title = language === "bm" ? lesson.titleBM : lesson.titleEN;
  const body = language === "bm" ? lesson.bodyBM : lesson.bodyEN;

  return (
    <article className="rounded-[24px] border border-learning-border bg-white p-5 md:p-7">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-display text-xl font-extrabold text-learning-text">{title}</h3>
        <button type="button" onClick={onClose} className="shrink-0 rounded-xl px-3 py-2 text-sm font-bold text-learning-text-muted hover:bg-learning-surface-muted">
          {t("learning.theory.closeLesson")}
        </button>
      </div>
      <div className="mt-5 whitespace-pre-line text-sm leading-7 text-learning-text">{body}</div>
      {(lesson.sourceIds.length ? lesson.sourceIds : [null]).map(sourceId => (
        <SourceCitation key={sourceId} sourceId={sourceId} sourceSection={`Bab ${getTheoryModuleById(lesson.moduleId)?.chapterNumber ?? "—"}`} lastVerifiedAt={getTheoryModuleById(lesson.moduleId)?.lastVerifiedAt} />
      ))}
      <LearningPager label={t("learning.theory.lessons")}
        previous={{ onClick: onPrevious, disabled: !hasPrevious, label: t("learning.theory.previousLesson") }}
        next={{ onClick: onNext, disabled: !hasNext, label: t("learning.theory.nextLesson") }} />
    </article>
  );
}

