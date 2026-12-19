"use client";

import PhotoBackdrop, { PHOTOS } from "./PhotoBackdrop";
import RoadTraffic from "./RoadTraffic";
import { useLanguage } from "@/lib/LanguageContext";
import { useScrollReveal } from "@/lib/useScrollReveal";
import { useAutoCycle } from "@/lib/useAutoCycle";
import PhoneBezel from "./PhoneBezel";
import AppPhoneScreen from "./AppPhoneScreen";
import VsBadge from "./VsBadge";
import { MagnifyingGlassIcon, ChatIcon, ClockIcon, CompareIcon } from "./icons";
import {
  SearchResultsMock,
  ChatMock,
  CompareNotesMock,
  WaitingMock,
  buildMockCopy,
  buildJourneyScreens,
} from "./screenMocks";

const INTERVAL_MS = 3000;

const TRADITIONAL_STEPS = [
  {
    Icon: MagnifyingGlassIcon,
    Mock: SearchResultsMock,
    titleKey: "howItWorks.old.step1Title",
    detailKey: "howItWorks.old.step1Detail",
  },
  {
    Icon: ChatIcon,
    Mock: ChatMock,
    titleKey: "howItWorks.old.step2Title",
    detailKey: "howItWorks.old.step2Detail",
  },
  {
    Icon: CompareIcon,
    Mock: CompareNotesMock,
    titleKey: "howItWorks.old.step3Title",
    detailKey: "howItWorks.old.step3Detail",
  },
  {
    Icon: ClockIcon,
    Mock: WaitingMock,
    titleKey: "howItWorks.old.step4Title",
    detailKey: "howItWorks.old.step4Detail",
  },
];

// Each column says what it is, rather than leaving it to be inferred from the heading.
// The two are the same shape so they read as a pair, and the old way is deliberately
// the duller of the two — the contrast is doing half the explaining.
function ColumnLabel({ children, tone }) {
  return (
    <p
      className={`inline-flex items-center rounded-full border border-black/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest ${
        tone === "new" ? "bg-brand-black text-brand-yellow" : "bg-white text-neutral-500"
      }`}
    >
      {children}
    </p>
  );
}

export default function HowItWorksComparison() {
  const { t } = useLanguage();
  const { revealed, setStepRef } = useScrollReveal(TRADITIONAL_STEPS.length);

  const journeyScreens = buildJourneyScreens(t);
  const mockCopy = buildMockCopy(t);
  const { index: phoneIndex } = useAutoCycle({
    length: journeyScreens.length,
    enabled: true,
    intervalMs: INTERVAL_MS,
  });
  const driveJeScreens = journeyScreens.map(({ Mock, captionKey }) => ({
    Mock,
    caption: t(captionKey),
  }));

  return (
    <>
    <section className="relative overflow-hidden bg-brand-yellow px-6 pb-36 pt-16 md:px-12 md:pb-44 md:pt-24">
      <PhotoBackdrop src={PHOTOS.crossroad} priority position="center 45%" />
      <div className="relative mx-auto max-w-6xl">
        <span className="inline-flex items-center rounded-full border border-black/15 bg-white/50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest backdrop-blur">
          {t("howItWorks.eyebrow")}
        </span>
        <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-[1.02] tracking-tight md:text-6xl">
          {t("howItWorks.title")}
        </h1>
        <p className="mt-5 max-w-xl text-lg font-medium text-neutral-900">{t("howItWorks.subtitle")}</p>
      </div>
      <RoadTraffic />
    </section>
    <section className="bg-brand-paper px-6 py-20 md:px-12 md:py-28">
      <div className="mx-auto max-w-6xl">
        <div>
          <div className="grid gap-10 md:grid-cols-[1fr_auto_320px] md:items-start md:gap-10">
            <div>
              <ColumnLabel tone="old">{t("howItWorks.old.columnLabel")}</ColumnLabel>

              <ol className="mt-5 flex flex-col gap-6">
              {TRADITIONAL_STEPS.map((step, index) => {
                const isRevealed = revealed > index;
                return (
                  <li
                    key={step.titleKey}
                    ref={setStepRef(index)}
                    data-reveal-index={index}
                    data-testid={`traditional-step-${index}`}
                    className={
                      "flex items-center gap-5 rounded-2xl border border-black/10 bg-white p-6 transition-all duration-500 motion-reduce:transition-none " +
                      (isRevealed ? "opacity-100 translate-x-0" : "opacity-40 -translate-x-2")
                    }
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-black text-brand-yellow">
                      <step.Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
                        {t("howItWorks.old.stepLabel")} {index + 1}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold">{t(step.titleKey)}</h3>
                      <p className="mt-1 text-sm text-neutral-600">{t(step.detailKey)}</p>
                    </div>
                    <div className="w-20 shrink-0" data-testid={`traditional-step-${index}-phone`}>
                      <PhoneBezel size="compact">
                        <step.Mock copy={mockCopy.waiting} />
                      </PhoneBezel>
                    </div>
                  </li>
                );
              })}
              <li className="rounded-2xl border-2 border-dashed border-neutral-400 p-6 text-center">
                <p className="font-display text-3xl font-extrabold tracking-tight">
                  {t("howItWorks.old.resultValue")}
                </p>
                <p className="mt-1 text-sm font-bold uppercase tracking-wide text-neutral-500">
                  {t("howItWorks.old.resultLabel")}
                </p>
              </li>
              </ol>
            </div>

            <VsBadge />

            {/* The label rides inside the sticky wrapper, so the pinned card never sits
                there unlabelled while the old-way steps scroll past it. */}
            <div className="md:sticky md:top-24">
              <ColumnLabel tone="new">{t("howItWorks.new.columnLabel")}</ColumnLabel>

              <div className="mt-5 rounded-3xl border border-black/10 bg-brand-yellow p-8 shadow-soft">
                <h2 className="font-display text-2xl font-extrabold">{t("howItWorks.new.title")}</h2>
                <p className="mt-2 text-sm text-neutral-700">{t("howItWorks.new.detail")}</p>

                <div className="mx-auto mt-6 w-full max-w-[210px]" data-testid="how-it-works-phone">
                  <AppPhoneScreen
                    screens={driveJeScreens}
                    index={phoneIndex}
                    testIdPrefix="how-it-works-phone-dot"
                  />
                </div>

                <div className="mt-8 rounded-2xl border border-black/10 bg-brand-paper p-5 text-brand-black">
                  <p className="font-display text-3xl font-extrabold tracking-tight">
                    {t("howItWorks.new.resultValue")}
                  </p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wide">
                    {t("howItWorks.new.resultLabel")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
