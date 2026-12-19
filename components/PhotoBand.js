"use client";

import { useLanguage } from "@/lib/LanguageContext";
import PhotoBackdrop, { PHOTOS } from "./PhotoBackdrop";

// A full-width duotone photo with one statement over it, breaking up the landing page between sections.
export default function PhotoBand() {
  const { t } = useLanguage();
  return (
    <section className="relative overflow-hidden px-6 py-28 md:px-12 md:py-40">
      <PhotoBackdrop src={PHOTOS.cityNight} wash="full" position="center 60%" />
      <div className="relative mx-auto max-w-4xl text-center">
        <h2 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">{t("band.title")}</h2>
        <p className="mx-auto mt-6 max-w-xl text-lg font-medium md:text-xl">{t("band.body")}</p>
      </div>
    </section>
  );
}
