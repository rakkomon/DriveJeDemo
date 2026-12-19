"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useOptionalAuth } from "@/lib/app/AuthContext";
import {
  BUDGET_CHOICES,
  LICENCE_CHOICES,
  PRIORITY_CHOICES,
  SCHEDULE_CHOICES,
  rankSchools,
  readMatchPrefs,
  writeMatchPrefs,
} from "@/lib/app/matching";
import { formatRinggit } from "@/lib/app/pricing";
import AppIcon from "./AppIcon";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";

const EMPTY_PREFS = { licenceClass: null, areas: [], priorities: [], schedule: [], budgetMax: undefined };
const TOTAL = 5;
const MAX_PRIORITIES = 2;

function Choice({ selected, onClick, children, disabled = false, role = "radio" }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-black/10 px-5 py-3 text-left font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
        selected ? "bg-brand-yellow shadow-soft" : "bg-white hover:-translate-y-0.5"
      }`}
    >
      {children}
      {selected && <AppIcon name="check" size={18} />}
    </button>
  );
}

export default function MatchFlow({ schools }) {
  const { t } = useAppLanguage();
  const auth = useOptionalAuth();
  const areas = useMemo(() => [...new Set(schools.map((school) => school.area))].sort(), [schools]);
  const [prefs, setPrefs] = useState(EMPTY_PREFS);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const saved = readMatchPrefs();
    if (saved?.licenceClass) {
      setPrefs({ ...EMPTY_PREFS, ...saved });
      setDone(true);
    }
  }, []);

  const toggleIn = (key, value, limit) =>
    setPrefs((previous) => {
      const list = previous[key];
      if (list.includes(value)) return { ...previous, [key]: list.filter((item) => item !== value) };
      if (limit && list.length >= limit) return previous;
      return { ...previous, [key]: [...list, value] };
    });

  function finish() {
    const saved = { ...prefs, budgetMax: prefs.budgetMax ?? null };
    writeMatchPrefs(saved);
    // Signed-in learners keep their answers on their account too, so they follow them to other devices.
    if (auth?.status === "signedIn") auth.saveProfile({ prefs: saved }).catch(() => {});
    setPrefs(saved);
    setDone(true);
  }

  if (done) {
    const ranked = rankSchools(schools, prefs).slice(0, 6);
    return (
      <>
        <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-14 md:px-12 md:py-20">
          <PhotoBackdrop src={PHOTOS.phoneNav} priority position="center 55%" />
          <div className="relative mx-auto max-w-6xl">
            <h1 className="font-display text-[2.5rem] font-extrabold leading-[0.95] tracking-tight md:text-6xl">{t("match.results.title")}</h1>
            <p className="mt-5 max-w-xl text-lg text-neutral-800">
              {t("match.results.body", { licence: t(`licence.${prefs.licenceClass}`) })}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setDone(false);
                  setStep(1);
                }}
                className="inline-flex min-h-11 items-center rounded-full border border-black/10 bg-brand-paper px-6 text-sm font-bold uppercase tracking-wide hover:bg-brand-black hover:text-brand-yellow"
              >
                {t("match.results.change")}
              </button>
              <Link
                href="/app#schools"
                className="inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900"
              >
                {t("match.results.all")}
              </Link>
            </div>
          </div>
        </section>

        <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
          <div className="mx-auto max-w-6xl">
            {ranked.length === 0 ? (
              <p className="text-lg">{t("match.results.none")}</p>
            ) : (
              <ol className="grid gap-5 md:grid-cols-2">
                {ranked.map(({ school, total, reasons, pkg }, index) => (
                  <li key={school.id}>
                    <Link
                      href={`/app/schools/${school.id}`}
                      className="flex h-full gap-5 rounded-3xl border border-black/10 bg-white p-6 shadow-soft transition hover:-translate-y-0.5"
                    >
                      <span className="font-display text-4xl font-extrabold leading-none">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-extrabold leading-tight">{school.name}</span>
                        <span className="mt-1 flex items-center gap-1.5 text-sm text-neutral-700">
                          <AppIcon name="pin" size={14} /> {school.area}
                          <span aria-hidden="true" className="mx-1">/</span>
                          <AppIcon name="star" size={14} /> {school.google.rating.toFixed(1)}
                        </span>
                        <span className="mt-3 block font-display text-2xl font-extrabold">
                          {formatRinggit(total)}
                        </span>
                        {reasons.length > 0 && (
                          <span className="mt-3 flex flex-wrap gap-2">
                            {reasons.map((reason) => (
                              <span key={reason} className="rounded-full border border-black/10 bg-brand-yellow px-3 py-0.5 text-xs font-bold">
                                {t(`match.reason.${reason}`)}
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </>
    );
  }

  const canContinue = step !== 1 || prefs.licenceClass;
  const questions = {
    1: { title: "match.q1" },
    2: { title: "match.q2", hint: "match.q2.hint" },
    3: { title: "match.q3", hint: "match.q3.hint" },
    4: { title: "match.q4", hint: "match.q4.hint" },
    5: { title: "match.q5" },
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-12 md:px-12 md:py-16">
        <PhotoBackdrop src={PHOTOS.phoneNav} priority position="center 55%" />
        <div className="relative mx-auto max-w-3xl">
          <p className="font-bold">{t("match.progress", { step, total: TOTAL })}</p>
          <div aria-hidden="true" className="mt-3 h-3 overflow-hidden rounded-full border border-black/10 bg-brand-paper">
            <div className="h-full bg-brand-black transition-[width] duration-300" style={{ width: `${(step / TOTAL) * 100}%` }} />
          </div>
          <h1 className="mt-8 font-display text-4xl font-extrabold leading-[1] tracking-tight md:text-5xl">{t(questions[step].title)}</h1>
          {questions[step].hint && <p className="mt-3 text-neutral-800">{t(questions[step].hint)}</p>}
        </div>
      </section>

      <section className="bg-brand-paper px-6 py-12 md:px-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <div role={step === 1 || step === 5 ? "radiogroup" : "group"} aria-label={t(questions[step].title)} className="grid gap-3 sm:grid-cols-2">
            {step === 1 &&
              LICENCE_CHOICES.map((choice) => (
                <Choice key={choice} selected={prefs.licenceClass === choice} onClick={() => setPrefs({ ...prefs, licenceClass: choice })}>
                  {t(`licence.${choice}`)}
                </Choice>
              ))}
            {step === 2 &&
              areas.map((area) => (
                <Choice key={area} role="checkbox" selected={prefs.areas.includes(area)} onClick={() => toggleIn("areas", area)}>
                  {area}
                </Choice>
              ))}
            {step === 3 &&
              PRIORITY_CHOICES.map((choice) => (
                <Choice
                  key={choice}
                  role="checkbox"
                  selected={prefs.priorities.includes(choice)}
                  disabled={!prefs.priorities.includes(choice) && prefs.priorities.length >= MAX_PRIORITIES}
                  onClick={() => toggleIn("priorities", choice, MAX_PRIORITIES)}
                >
                  {t(`match.priority.${choice}`)}
                </Choice>
              ))}
            {step === 4 &&
              SCHEDULE_CHOICES.map((choice) => (
                <Choice key={choice} role="checkbox" selected={prefs.schedule.includes(choice)} onClick={() => toggleIn("schedule", choice)}>
                  {t(`match.schedule.${choice}`)}
                </Choice>
              ))}
            {step === 5 &&
              BUDGET_CHOICES.map((choice) => (
                <Choice key={choice ?? "none"} selected={prefs.budgetMax === choice} onClick={() => setPrefs({ ...prefs, budgetMax: choice })}>
                  {choice === null ? t("match.budget.none") : t("match.budget.upTo", { amount: formatRinggit(choice) })}
                </Choice>
              ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/10 px-5 text-sm font-bold hover:bg-brand-black hover:text-brand-yellow"
              >
                <AppIcon name="arrowLeft" size={16} /> {t("match.back")}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => (step === TOTAL ? finish() : setStep(step + 1))}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-black px-7 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {step === TOTAL ? t("match.seeMatches") : t("match.next")}
              {step < TOTAL && <AppIcon name="arrowRight" size={16} />}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
