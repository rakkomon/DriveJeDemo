"use client";

import { useLanguage } from "@/lib/LanguageContext";
import HairlineCardGrid from "./HairlineCardGrid";
import PillarCard from "./PillarCard";
import Reveal from "./Reveal";
import {
  HomeMock,
  SchoolsListMock,
  SchoolReviewMock,
  PayMock,
  ScheduleMock,
  FeeBreakdownMock,
  buildMockCopy,
} from "./screenMocks";
import {
  MagnifyingGlassIcon,
  StarIcon,
  CreditCardIcon,
  CalendarIcon,
} from "./icons";

// The four things a student actually does in the app. "Transparent" and "Comply"
// used to sit here as a fifth and sixth pillar, but neither is something you do —
// they are reasons to trust the thing, not things you do. Comply never even had a
// screen to show.
function buildPillars(copy) {
  return [
    {
      titleKey: "solution.discoverTitle",
      detailKey: "solution.discoverDetail",
      Icon: MagnifyingGlassIcon,
      screens: [
        { Mock: () => <HomeMock copy={copy.home} />, captionKey: "solution.discoverCaption" },
        {
          Mock: () => <SchoolsListMock copy={copy.schoolsList} />,
          captionKey: "solution.compareCaption",
        },
      ],
    },
    {
      titleKey: "solution.reviewTitle",
      detailKey: "solution.reviewDetail",
      Icon: StarIcon,
      screens: [
        {
          Mock: () => <SchoolReviewMock copy={copy.schoolReview} />,
          captionKey: "solution.reviewCaption",
        },
      ],
    },
    {
      // The fee breakdown follows the package picker here rather than standing alone:
      // choose a package, then see exactly what it costs.
      titleKey: "solution.payTitle",
      detailKey: "solution.payDetail",
      Icon: CreditCardIcon,
      screens: [
        { Mock: () => <PayMock copy={copy.pay} />, captionKey: "solution.payCaption" },
        {
          Mock: () => <FeeBreakdownMock copy={copy.feeBreakdown} />,
          captionKey: "solution.transparentCaption",
        },
      ],
    },
    {
      titleKey: "solution.bookTitle",
      detailKey: "solution.bookDetail",
      Icon: CalendarIcon,
      screens: [
        { Mock: () => <ScheduleMock copy={copy.schedule} />, captionKey: "solution.bookCaption" },
      ],
    },
  ];
}

export default function SolutionSection() {
  const { t } = useLanguage();
  const pillars = buildPillars(buildMockCopy(t));

  return (
    <section className="bg-brand-yellow px-6 py-20 md:px-12 md:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <span className="inline-flex items-center rounded-full border border-black/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-black">
            {t("solution.eyebrow")}
          </span>
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t("solution.title")}
          </h2>
          <div className="mt-5 h-0.5 w-24 bg-brand-black" />
        </Reveal>

        <HairlineCardGrid
          tone="soft"
          gridClassName="sm:grid-cols-2 md:grid-cols-4"
          className="mt-12"
        >
          {pillars.map((pillar) => (
            <PillarCard
              key={pillar.titleKey}
              Icon={pillar.Icon}
              title={t(pillar.titleKey)}
              detail={t(pillar.detailKey)}
              screens={pillar.screens.map(({ Mock, captionKey }) => ({
                Mock,
                caption: t(captionKey),
              }))}
            />
          ))}
        </HairlineCardGrid>
      </div>
    </section>
  );
}
