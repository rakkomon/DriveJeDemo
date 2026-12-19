"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { clearCompare, useCompareIds } from "@/lib/app/compareStore";

// Appears once a school is picked, so the way to the comparison is always one tap away while browsing.
export default function CompareBar() {
  const { t } = useAppLanguage();
  const ids = useCompareIds();
  if (ids.length === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-full border border-black/10 bg-brand-yellow py-2 pl-6 pr-2 shadow-soft">
        <p aria-live="polite" className="font-display font-extrabold">
          {t("compare.bar", { count: ids.length })}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={clearCompare} className="min-h-11 rounded-full px-4 text-sm font-bold hover:underline">
            {t("compare.clear")}
          </button>
          <Link
            href="/app/compare"
            className="inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900"
          >
            {t("compare.go")}
          </Link>
        </div>
      </div>
    </div>
  );
}
