"use client";

import { useLanguage } from "@/lib/LanguageContext";
import Link from "next/link";
import { BOOKING_OPEN } from "@/lib/launchDate";
import PhotoBackdrop, { PHOTOS } from "./PhotoBackdrop";
import WaitlistForm from "./WaitlistForm";

export default function CTASection({ bookingOpen = BOOKING_OPEN }) {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden bg-brand-yellow px-6 py-20 md:px-12 md:py-28">
      <PhotoBackdrop src={PHOTOS.coastHighway} position="center 35%" />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-lg">
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t(bookingOpen ? "ctaBook.title" : "ctaRepeat.title")}
          </h2>
          <p className="mt-4 text-lg text-neutral-800">{t(bookingOpen ? "ctaBook.subtitle" : "ctaRepeat.subtitle")}</p>
        </div>

        {bookingOpen ? (
          <Link
            href="/app"
            className="inline-flex min-h-14 items-center justify-center rounded-full bg-brand-black px-10 font-display font-bold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue md:shrink-0"
          >
            {t("hero.bookCta")}
          </Link>
        ) : (
          <div className="glass w-full max-w-md rounded-3xl p-6 text-brand-black md:shrink-0">
            <WaitlistForm />
          </div>
        )}
      </div>
    </section>
  );
}
