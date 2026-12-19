"use client";

import { useLanguage } from "@/lib/LanguageContext";
import Reveal from "./Reveal";
import HairlineCardGrid from "./HairlineCardGrid";
import {
  GiftIcon,
  ShieldIcon,
  LockIcon,
  CalendarIcon,
  PercentIcon,
  GlobeIcon,
  ArrowsClockwiseIcon,
} from "./icons";

const BENEFITS = [
  { titleKey: "schools.benefit1Title", detailKey: "schools.benefit1Detail", Icon: GiftIcon },
  { titleKey: "schools.benefit2Title", detailKey: "schools.benefit2Detail", Icon: ShieldIcon },
  { titleKey: "schools.benefit3Title", detailKey: "schools.benefit3Detail", Icon: LockIcon },
  { titleKey: "schools.benefit4Title", detailKey: "schools.benefit4Detail", Icon: CalendarIcon },
  { titleKey: "schools.benefit5Title", detailKey: "schools.benefit5Detail", Icon: PercentIcon },
  { titleKey: "schools.benefit6Title", detailKey: "schools.benefit6Detail", Icon: GlobeIcon },
  {
    titleKey: "schools.benefit7Title",
    detailKey: "schools.benefit7Detail",
    Icon: ArrowsClockwiseIcon,
  },
];

export default function SchoolBenefits() {
  const { t } = useLanguage();

  return (
    <section>
      <Reveal>
        <span className="inline-flex items-center rounded-full border border-black/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
          {t("schools.benefitsEyebrow")}
        </span>
        <div className="mt-5 h-0.5 w-24 bg-brand-black" />
      </Reveal>

      <HairlineCardGrid
        tone="soft"
        gridClassName="sm:grid-cols-2"
        spanLastOnOddAt="sm"
        className="mt-10"
      >
        {BENEFITS.map((benefit, index) => (
          // The card surface stays painted and only its contents animate: the grid
          // draws its hairlines by letting a black backing show through the gaps
          // between cards, so a transparent card reveals a black void instead.
          <div key={benefit.titleKey} className="bg-brand-cream p-6">
            <Reveal delay={Math.min(index, 5) * 70}>
              <benefit.Icon className="h-6 w-6 text-brand-black" />
              <h3 className="mt-3 font-display text-lg font-bold">{t(benefit.titleKey)}</h3>
              <p className="mt-2 text-sm text-neutral-600">{t(benefit.detailKey)}</p>
            </Reveal>
          </div>
        ))}
      </HairlineCardGrid>
    </section>
  );
}
