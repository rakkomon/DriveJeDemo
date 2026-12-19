"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";

// A booking screen whose real content lands in a later build step: landing-style yellow title band, then a paper
// panel saying what will be here, with a working way onward.
export default function BookingPage({ titleKey, bodyKey, cta = { href: "/app", labelKey: "cta.findSchool" }, showNote = true }) {
  const { t } = useAppLanguage();

  return (
    <>
      <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-14 md:px-12 md:py-20">
        <PhotoBackdrop src={PHOTOS.instructor} priority position="center 30%" />
        <div className="relative mx-auto max-w-6xl">
          <h1 className="font-display text-[2.5rem] font-extrabold leading-[0.95] tracking-tight md:text-6xl">{t(titleKey)}</h1>
        </div>
      </section>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl rounded-3xl border border-black/10 bg-white p-6 shadow-soft md:p-8">
            <p className="text-lg leading-8">{t(bodyKey)}</p>
            {cta && (
              <Link
                href={cta.href}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900"
              >
                {t(cta.labelKey)}
              </Link>
            )}
          </div>
          {showNote && <p className="mt-6 text-sm text-neutral-600">{t("placeholder.note")}</p>}
        </div>
      </section>
    </>
  );
}
