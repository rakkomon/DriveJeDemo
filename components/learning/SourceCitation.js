"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getSourceById } from "@/lib/learning/learningContentService";

export default function SourceCitation({ sourceId, sourcePage, sourceSection, lastVerifiedAt }) {
  const { t } = useLearningLanguage();
  const source = getSourceById(sourceId);

  return (
    <aside className="mt-5 rounded-2xl border border-learning-border bg-learning-surface-muted p-4 text-xs leading-6 text-learning-text-muted" aria-label={t("learning.citation.label")}>
      {source ? (
        <>
          <p className="font-bold text-learning-text">{source.documentTitle} ({source.documentDate})</p>
          <p>{source.authority}</p>
          {sourceSection && <p>{sourceSection}</p>}
          <p>{sourcePage ? t("learning.citation.page", { page: sourcePage }) : t(source.id === "SRC-KPP-G-2025" ? "learning.citation.pagePending" : "learning.citation.locationPending")}</p>
          {source.url && <a className="underline" href={source.url}>{t("learning.citation.open")}</a>}
        </>
      ) : <p>{t("learning.citation.missing")}</p>}
      <p>{lastVerifiedAt ? t("learning.citation.checked", { date: lastVerifiedAt }) : t("learning.citation.datePending")}</p>
    </aside>
  );
}
