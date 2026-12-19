"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";
import LearningPageHeading from "./LearningPageHeading";
import LearningSectionCard from "./LearningSectionCard";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";
import { sectionCatalog } from "@/lib/learning/practiceBank/catalog";

export default function LearningDashboard() {
  const { language, t } = useLearningLanguage();
  const cards = [
    // The card draws its own arrow; the shared label ends in "→" for the practice page's plain button.
    ...sectionCatalog.map((section) => ({ href: `/learning/practice/${section.id}`, icon: "clipboard", title: `${t("practice.section", { section: section.section })} · ${section.title[language]}`, description: section.description[language], status: "practice", cta: t("practice.start", { count: section.count }).replace(/\s*→$/, "") })),
    {
      href: "/learning/theory",
      icon: "book",
      title: t("notes.title"),
      description: t("notes.description"),
      status: "preview",
      cta: t("notes.open"),
    },
    {
      href: "/learning/colour-blindness",
      icon: "eye",
      title: t("learning.colour.title"),
      description: t("learning.dashboard.colourDescription"),
      status: "awaiting_source",
      cta: t("learning.dashboard.openSection"),
    },
    {
      href: "/learning/road-signs",
      icon: "signs",
      title: t("learning.roadSigns.title"),
      description: t("learning.dashboard.roadSignsDescription"),
      status: "preview",
      cta: t("learning.dashboard.openSection"),
    },
    {
      href: "/learning/videos",
      icon: "play",
      title: t("learning.videos.title"),
      description: t("learning.dashboard.videosDescription"),
      status: "awaiting_source",
      cta: t("learning.dashboard.openSection"),
    },
    {
      href: "/learning/mock-test",
      icon: "clipboard",
      title: t("learning.mock.title"),
      description: t("mock.intro"),
      status: "practice",
      cta: t("learning.dashboard.openSection"),
    },
  ];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow py-14 md:py-20">
        <PhotoBackdrop src={PHOTOS.nightHighway} priority position="center 65%" />
        <div className="relative mx-auto max-w-5xl px-5 md:px-8 [&>div>div]:max-w-none [&_p]:max-w-none">
          <LearningPageHeading
            title={t("learning.dashboard.title")}
            description={t("hub.description")}
          />
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/learning/practice/a" className="inline-flex min-h-12 items-center justify-center rounded-full border border-black/15 bg-white/85 px-7 font-display text-sm font-bold uppercase tracking-wide shadow-soft backdrop-blur transition-[background-color,transform] duration-100 hover:bg-white active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
              {t("hub.start")}
            </Link>
            <Link href="/learning/road-signs" className="inline-flex min-h-12 items-center justify-center rounded-full border border-black/15 bg-white/60 px-7 font-display text-sm font-bold uppercase tracking-wide backdrop-blur transition-[background-color,transform] duration-100 hover:bg-white active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
              {t("learning.dashboard.previewSigns")}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-8 md:px-8 md:py-12">
        <section aria-label={t("learning.navigation.label")} className="grid gap-4 sm:grid-cols-2 sm:[&>article:last-child]:col-span-2">
          {cards.map((card) => (
            <LearningSectionCard key={card.href} {...card} />
          ))}
        </section>

        <p className="mt-8 flex items-center justify-center gap-2 text-center text-xs leading-5 text-learning-text-muted">
          <LearningIcon name="shield" size={17} />
          {t("learning.common.contentGuard")}
        </p>
      </div>
    </div>
  );
}
