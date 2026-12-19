"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import Link from "next/link";
import { BOOKING_OPEN, DEMO_SCHOOLS, LAUNCH_DATE } from "@/lib/launchDate";
import CountdownBadge from "./CountdownBadge";
import RoadTraffic from "./RoadTraffic";
import PhotoBackdrop, { PHOTOS } from "./PhotoBackdrop";
import WaitlistForm from "./WaitlistForm";

const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-brand-black px-7 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";
const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-black/15 bg-white/60 px-7 font-display text-sm font-bold uppercase tracking-wide backdrop-blur transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";
// The demo button reads as an invitation, so it stays in sentence case.
const demoButton = secondaryButton.replace(" uppercase tracking-wide", " text-base");

// bookingOpen comes from the manual launch switch (lib/launchDate.js): off keeps the countdown and waitlist,
// on swaps them for the way into booking. While booking is a demo, the countdown and waitlist stay and a button
// leads to the demo.
export default function Hero({ bookingOpen = BOOKING_OPEN, demo = DEMO_SCHOOLS }) {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden bg-brand-yellow px-6 pb-32 pt-12 md:px-12 md:pb-44 md:pt-16">
      <PhotoBackdrop src={PHOTOS.interchange} priority position="center 40%" />
      <div className="relative mx-auto max-w-6xl">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">
                {t("brand.name")}
              </span>

              <span className="inline-flex items-center rounded-full bg-brand-black px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-yellow">
                {t(bookingOpen ? "hero.eyebrowOpen" : "hero.eyebrow")}
              </span>
            </div>

            {/* One sentence per line, so a line never breaks between "harga." and "Tempah". The space keeps the
                heading's accessible name readable as one sentence after another. */}
            <h1 className="mt-8 font-display text-[min(8.4vw,2.75rem)] font-extrabold leading-[1] tracking-tight md:text-[min(5.2vw,3.75rem)]">
              {t("hero.headline")
                .split(/(?<=\.)\s+/)
                .map((sentence, index) => (
                  <span key={sentence} className="block">
                    {index > 0 && " "}
                    {sentence}
                  </span>
                ))}
            </h1>
            <p className="mt-6 max-w-lg text-lg text-neutral-800 md:text-xl">
              {t("hero.subheadline")}
            </p>

            {bookingOpen ? (
              <div className="mt-8">
                <div className="flex flex-wrap gap-3">
                  <Link href="/app" className={primaryButton}>
                    {t("hero.bookCta")}
                  </Link>
                  <Link href="/app#schools" className={secondaryButton}>
                    {t("hero.compareCta")}
                  </Link>
                </div>
                <p className="mt-4 text-sm font-bold text-neutral-800">{t("hero.bookLine")}</p>
              </div>
            ) : (
              <div className="mt-8">
                <CountdownBadge targetDate={LAUNCH_DATE} />
                {demo && (
                  <div className="mt-6">
                    <Link href="/app" className={demoButton}>
                      {t("hero.demoCta")}
                    </Link>
                    <p className="mt-3 text-sm font-bold text-neutral-800">{t("hero.demoLine")}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* The mark on its own, no disc behind it. The shadow lifts the yellow wheel off the
              yellow-washed photo, which it would otherwise sink into. */}
          <div className="hidden shrink-0 md:block">
            <Image
              src="/logo-icon.png"
              alt=""
              width={160}
              height={160}
              className="select-none drop-shadow-[0_6px_18px_rgb(0_0_0/0.28)] md:h-36 md:w-36 lg:h-44 lg:w-44"
            />
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-10 md:mt-14 md:flex-row md:items-center md:justify-center md:gap-20">
          <div className="glass w-full max-w-md rounded-3xl p-6">
            {bookingOpen ? (
              <>
                <h2 className="font-display text-xl font-bold">{t("hero.bookCardTitle")}</h2>
                <p className="mt-1 text-sm text-neutral-700">{t("hero.bookCardBody")}</p>
                <Link href="/app" className={`${primaryButton} mt-5 w-full`}>
                  {t("hero.bookCta")}
                </Link>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl font-bold">{t("hero.formTitle")}</h2>
                <p className="mt-1 text-sm text-neutral-700">{t("hero.formSubtitle")}</p>
                <div className="mt-5">
                  <WaitlistForm />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <RoadTraffic />
    </section>
  );
}
