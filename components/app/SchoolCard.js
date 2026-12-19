"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { COMPARE_LIMIT, toggleCompare, useCompareIds } from "@/lib/app/compareStore";
import { formatRinggit, fromPrice } from "@/lib/app/pricing";
import AppIcon from "./AppIcon";
import SaveButton from "./SaveButton";
import SchoolPhoto from "./SchoolPhoto";

export function formatCount(count, language) {
  return count.toLocaleString(language === "bm" ? "ms-MY" : "en-MY");
}

// Photo-first, the way Fresha lists venues: picture with the heart and a status badge, then name and rating, area,
// and the price line. The whole card opens the school; Compare and the heart are separate controls.
export default function SchoolCard({ school, group = "car", showCompare = true }) {
  const { language, t } = useAppLanguage();
  const quoteOnly = school.packages.length === 0;
  const price = quoteOnly ? null : fromPrice(school, group);
  const groupLabel = t(group === "car" ? "filters.car" : "filters.motorcycle").toLowerCase();
  const compareIds = useCompareIds();
  const comparing = compareIds.includes(school.id);
  const compareFull = !comparing && compareIds.length >= COMPARE_LIMIT;

  return (
    <article className="group relative flex w-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-black/10 bg-brand-paper shadow-soft transition group-hover:-translate-y-0.5 group-hover:shadow-lift">
        <SchoolPhoto school={school} />
        {school.demo ? (
          <span className="absolute left-3 top-3 rounded-full bg-brand-black px-3 py-0.5 text-xs font-bold text-brand-yellow">
            {t("demo.badge")}
          </span>
        ) : (
          <span
            className={`absolute left-3 top-3 rounded-full border border-black/10 px-3 py-0.5 text-xs font-bold ${
              quoteOnly ? "bg-white" : "bg-brand-yellow"
            }`}
          >
            {t(quoteOnly ? "card.badge.quote" : "card.badge.online")}
          </span>
        )}
        <div className="absolute right-3 top-3 z-10">
          <SaveButton school={school} />
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-extrabold leading-tight">
          <Link href={`/app/schools/${school.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {school.name}
          </Link>
        </h3>
        {school.google && Number.isFinite(school.google.rating) && <p className="flex shrink-0 items-center gap-1 text-sm font-bold">
          <AppIcon name="star" size={14} className="text-brand-black" />
          {school.google.rating.toFixed(1)}
        </p>}
      </div>
      <p className="mt-1 text-sm text-neutral-700">{school.area}</p>
      {school.google && Number.isFinite(school.google.count) && <p className="text-sm text-neutral-600">{t(school.demo ? "demo.ratingCount" : "card.reviewsGoogle", { count: formatCount(school.google.count, language) })}</p>}
      <p className="mt-2 text-sm">
        {quoteOnly ? (
          <span className="font-bold text-neutral-700">{t("card.quoteOnly")}</span>
        ) : price === null ? (
          <span className="font-bold text-neutral-700">{t("card.notOffered", { group: groupLabel })}</span>
        ) : (
          <>
            <span className="text-neutral-700">{t("card.from")} </span>
            <span className="font-display text-base font-extrabold">{formatRinggit(price)}</span>
            <span className="text-neutral-700"> {t("card.allIn")}</span>
          </>
        )}
      </p>

      {showCompare && (
        <button
          type="button"
          aria-pressed={comparing}
          disabled={compareFull}
          title={compareFull ? t("compare.full") : undefined}
          onClick={() => toggleCompare(school.id)}
          className={`relative z-10 mt-3 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            comparing ? "bg-brand-yellow" : "bg-white hover:bg-brand-yellow"
          }`}
        >
          {comparing && <AppIcon name="check" size={14} />}
          {t(comparing ? "compare.added" : "compare.add")}
        </button>
      )}
    </article>
  );
}
