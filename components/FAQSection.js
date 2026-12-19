"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/LanguageContext";
import { FramedPhoto, PHOTOS } from "./PhotoBackdrop";

// Display order, not key order — the qN names are stable identifiers and deliberately
// no longer run 1-8 down the page. Questions about DriveJe itself come first, because
// that is what someone who just landed is actually asking; the two background
// questions about the industry answer themselves further down, once they care.
const ITEMS = [
  // About DriveJe
  { questionKey: "faq.q1Question", answerKey: "faq.q1Answer" },
  { questionKey: "faq.q2Question", answerKey: "faq.q2Answer" },
  { questionKey: "faq.q5Question", answerKey: "faq.q5Answer" },
  { questionKey: "faq.q6Question", answerKey: "faq.q6Answer" },
  { questionKey: "faq.q8Question", answerKey: "faq.q8Answer" },
  { questionKey: "faq.q7Question", answerKey: "faq.q7" },
  // General background on getting a licence in Malaysia
  { questionKey: "faq.q3Question", answerKey: "faq.q3Answer" },
  { questionKey: "faq.q4Question", answerKey: "faq.q4Answer" },
];

export default function FAQSection() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-paper px-6 py-20 md:px-12 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_minmax(0,20rem)]">
        <div>
        <span className="inline-flex items-center rounded-full border border-black/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
          {t("faq.eyebrow")}
        </span>
        <h2 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
          {t("faq.title")}
        </h2>
        <div className="mt-5 h-0.5 w-24 bg-brand-black" />

        <div className="mt-10 divide-y divide-black/10 border-y border-black/10">
          {ITEMS.map((item) => (
            <details key={item.questionKey} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-display text-lg font-bold marker:content-none [&::-webkit-details-marker]:hidden">
                {t(item.questionKey)}
                {/* A plus that turns into a cross: the row says it opens before it is tapped. */}
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="mt-1 h-5 w-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-open:rotate-45"
                >
                  <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </summary>
              <div className="mt-3 text-sm text-neutral-600">
                {item.answerKey === "faq.q7" ? (
                  <p>
                    {t("faq.q7AnswerPrefix")}
                    <Link href="/schools" className="font-semibold text-brand-blue underline">
                      {t("faq.q7AnswerLinkText")}
                    </Link>
                    {t("faq.q7AnswerSuffix")}
                  </p>
                ) : (
                  <p>{t(item.answerKey)}</p>
                )}
              </div>
            </details>
          ))}
        </div>
        </div>
        <FramedPhoto src={PHOTOS.instructor} className="hidden aspect-[3/4] md:block" sizes="20rem" position="30% center" />
      </div>
    </section>
  );
}
