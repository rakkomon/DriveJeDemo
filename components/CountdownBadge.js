"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { timeUntilLaunch } from "@/lib/timeUntilLaunch";
import { AppleIcon, GooglePlayIcon } from "./icons";

// Store names are trademarks, not copy — they read the same in both languages.
const STORES = [
  { name: "App Store", Icon: AppleIcon },
  { name: "Google Play", Icon: GooglePlayIcon },
];

export default function CountdownBadge({ targetDate, now }) {
  const { t } = useLanguage();
  // Starts as null so the very first render is identical on server and
  // client (no IntersectionObserver-style clock read during SSR) — the real
  // clock only starts ticking once mounted, in the effect below.
  const [tick, setTick] = useState(null);

  useEffect(() => {
    if (now) {
      return undefined;
    }

    setTick(new Date());
    const interval = setInterval(() => setTick(new Date()), 1000);
    return () => clearInterval(interval);
  }, [now]);

  const { days, hours, minutes, seconds } = timeUntilLaunch(
    targetDate,
    now ?? tick ?? targetDate
  );

  const units = [
    { value: days, labelKey: "hero.countdownDays" },
    { value: hours, labelKey: "hero.countdownHours" },
    { value: minutes, labelKey: "hero.countdownMinutes" },
    { value: seconds, labelKey: "hero.countdownSeconds" },
  ];

  return (
    // The digits used to sit here unlabelled, between the subheadline and the
    // waitlist form, so they read as an offer timer. The sentence now runs top to
    // bottom through the card — what is happening, how long, and where — and the
    // group is labelled so it reaches a screen reader as one thing, not four numbers.
    <div
      role="group"
      aria-label={`${t("countdown.label")} — ${t("countdown.comingTo")} App Store, Google Play`}
      className="glass inline-block rounded-3xl px-4 py-3 sm:px-6 sm:py-4"
    >
      <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 sm:text-xs">
        {t("countdown.label")}
      </p>

      <div className="mt-2 flex items-center gap-2 sm:gap-4">
        {units.map((unit, index) => (
          <div key={unit.labelKey} className="flex items-center gap-2 sm:gap-4">
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl md:text-4xl">
                {String(unit.value).padStart(2, "0")}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wide text-neutral-500 sm:text-[10px]">
                {t(unit.labelKey)}
              </span>
            </div>
            {index < units.length - 1 && (
              <span className="font-display text-xl font-extrabold text-neutral-300 sm:text-2xl md:text-3xl">
                :
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 border-t border-neutral-300 pt-3 sm:mt-4 sm:pt-4">
        {/* Label on its own line: side by side with both pills it wraps to three
            ragged rows on a 320px screen, and "Akan tersedia di" is the longer
            of the two languages. */}
        <span className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500">
          {t("countdown.comingTo")}
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {STORES.map(({ name, Icon }) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white/60 px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs"
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
