"use client";

import Image from "next/image";
import { useEffect, useReducer, useRef, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import PhoneBezel from "./PhoneBezel";
import { CalendarIcon, CheckCircleIcon, CreditCardIcon, MagnifyingGlassIcon, StarIcon } from "./icons";
import { HomeMock, LearnMock, ScheduleMock, SchoolReviewMock, SchoolsListMock, buildMockCopy } from "./screenMocks";
import {
  AvailabilityMock,
  DetailsMock,
  PaidMock,
  PlanChoiceMock,
  PriceMock,
  ProgressMock,
  QuizMock,
  RequestMock,
  buildWalkthroughCopy,
} from "./walkthroughMocks";

// Took over from the hero phone: the same "one app, every step" story, now played beat by beat.
// Each chapter is a part of the learner journey; each beat is one caption plus one screen.
export const BEAT_MS = 3200;
const TICK_MS = 100;
const SPEEDS = [1, 1.5, 2];

export function buildChapters(t) {
  const copy = buildMockCopy(t);
  const wt = buildWalkthroughCopy(t);
  return [
    {
      id: "find",
      Icon: MagnifyingGlassIcon,
      beats: [
        () => <HomeMock copy={copy.home} />,
        () => <SchoolsListMock copy={copy.schoolsList} />,
        () => <SchoolReviewMock copy={copy.schoolReview} />,
      ],
    },
    {
      id: "book",
      Icon: CheckCircleIcon,
      beats: [
        () => <DetailsMock copy={wt.details} />,
        () => <AvailabilityMock copy={wt.availability} />,
        () => <RequestMock copy={wt.request} />,
      ],
    },
    {
      id: "pay",
      Icon: CreditCardIcon,
      beats: [
        () => <PriceMock copy={wt.price} />,
        () => <PlanChoiceMock copy={wt.plan} />,
        () => <PaidMock copy={wt.paid} />,
      ],
    },
    {
      id: "lessons",
      Icon: CalendarIcon,
      beats: [() => <ScheduleMock copy={copy.schedule} />, () => <ProgressMock copy={wt.progress} />],
    },
    {
      id: "theory",
      Icon: StarIcon,
      beats: [() => <LearnMock copy={copy.learn} />, () => <QuizMock copy={wt.quiz} />],
    },
  ];
}

// Position and clock change together, so a tick that crosses a beat boundary moves on in the same step.
function step(state, beatCounts) {
  if (state.beat + 1 < beatCounts[state.chapter]) return { ...state, beat: state.beat + 1 };
  return { ...state, chapter: (state.chapter + 1) % beatCounts.length, beat: 0 };
}

function reducer(state, action) {
  switch (action.type) {
    case "tick": {
      let next = { ...state, elapsed: state.elapsed + action.ms };
      while (next.elapsed >= BEAT_MS) next = { ...step(next, action.beatCounts), elapsed: next.elapsed - BEAT_MS };
      return next;
    }
    case "next":
      return { ...step(state, action.beatCounts), elapsed: 0 };
    case "goTo":
      return { chapter: action.chapter, beat: 0, elapsed: 0 };
    default:
      return state;
  }
}

function useInView(ref) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return inView;
}

export default function SelfWalkthrough() {
  const { t } = useLanguage();
  const chapters = buildChapters(t);
  const sectionRef = useRef(null);
  const tabsRef = useRef(null);
  const inView = useInView(sectionRef);
  const [{ chapter, beat, elapsed }, dispatch] = useReducer(reducer, { chapter: 0, beat: 0, elapsed: 0 });
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);

  // Reduced motion: start still and let the visitor step through by hand.
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  const playing = inView && !paused;
  const beatCounts = chapters.map((c) => c.beats.length);
  const countsKey = beatCounts.join(",");

  // On phones the tabs are a sideways row; keep the playing chapter in view without moving the page.
  useEffect(() => {
    const list = tabsRef.current;
    const tab = list?.children[chapter];
    if (!tab || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo?.({ left: tab.offsetLeft - 16, behavior: "smooth" });
  }, [chapter]);

  const goTo = (i) => dispatch({ type: "goTo", chapter: i });
  const next = () => dispatch({ type: "next", beatCounts });

  useEffect(() => {
    if (!playing) return undefined;
    const counts = countsKey.split(",").map(Number);
    const id = setInterval(() => dispatch({ type: "tick", ms: TICK_MS * speed, beatCounts: counts }), TICK_MS);
    return () => clearInterval(id);
  }, [playing, speed, countsKey]);

  const active = chapters[chapter];
  // Called, not rendered as <Screen />: the stage re-renders every tick, and a fresh component type each
  // time would remount the screen and restart its animations.
  const screen = active.beats[beat]();
  const key = `walkthrough.${active.id}.${beat + 1}`;
  const chips = t(`${key}.chips`);
  const body = t(`${key}.body`);
  const beatProgress = Math.min(elapsed / BEAT_MS, 1);
  const chapterProgress = (beat + beatProgress) / active.beats.length;
  const c = `walkthrough.${active.id}.callout`;

  return (
    <section ref={sectionRef} aria-labelledby="walkthrough-title" className="bg-brand-paper px-4 py-20 md:px-8 md:py-28">
      <h2
        id="walkthrough-title"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center font-display text-3xl font-bold tracking-tight text-neutral-700 md:text-5xl"
      >
        {t("walkthrough.title")}
        <Image src="/logo-horizontal.png" alt="DriveJe!" width={260} height={64} className="h-9 w-auto md:h-14" />
      </h2>

      <div className="mx-auto mt-10 grid max-w-7xl gap-4 md:mt-14 lg:grid-cols-[260px_1fr] lg:gap-6 xl:grid-cols-[300px_1fr]">
        <div ref={tabsRef} role="tablist" aria-label={t("walkthrough.chaptersLabel")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-3 lg:overflow-visible lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {chapters.map(({ id, Icon }, i) => {
            const on = i === chapter;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls="walkthrough-stage"
                data-testid={`walkthrough-tab-${id}`}
                onClick={() => goTo(i)}
                className={`relative flex min-h-12 flex-shrink-0 items-center justify-end gap-3 overflow-hidden rounded-2xl border bg-white px-3 py-2 text-right font-display font-bold transition-[color,box-shadow,border-color] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue lg:min-h-[68px] lg:px-4 ${
                  on ? "border-brand-black text-brand-black shadow-lift" : "border-black/5 text-neutral-400 hover:text-neutral-700"
                }`}
              >
                <span className="text-sm lg:text-lg">{t(`walkthrough.${id}.tab`)}</span>
                <span className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-xl lg:h-11 lg:w-11 ${on ? "bg-brand-yellow" : "bg-brand-cream"}`}>
                  <Icon className={`h-4 w-4 lg:h-5 lg:w-5 ${on ? "text-brand-black" : "text-neutral-400"}`} />
                </span>
                {on && (
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-brand-black/10">
                    <span className="block h-full bg-brand-yellow transition-[width] duration-100 ease-linear" style={{ width: `${chapterProgress * 100}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          id="walkthrough-stage"
          role="tabpanel"
          data-wt-paused={!playing || undefined}
          style={{ "--wt-speed": speed }}
          className="relative overflow-hidden rounded-[32px] bg-[radial-gradient(120%_90%_at_70%_40%,#fff_0%,#f3f1e8_55%,#ebe7d8_100%)] px-5 pb-8 pt-20 md:px-10 md:py-16 xl:py-12"
        >
          <div className="absolute right-4 top-4 z-20 flex gap-2 md:right-6 md:top-6">
            <button
              type="button"
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
              aria-label={t("walkthrough.speedLabel")}
              className="h-11 min-w-14 rounded-full bg-brand-black px-4 font-display text-sm font-bold text-brand-yellow shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              {speed}x
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={t(paused ? "walkthrough.play" : "walkthrough.pause")}
              className="grid h-11 w-11 place-items-center rounded-full bg-brand-black text-brand-yellow shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              {paused ? (
                <svg viewBox="0 0 16 16" className="h-4 w-4 translate-x-px fill-current" aria-hidden>
                  <path d="M4 2.5v11l9-5.5z" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="h-4 w-4 fill-current" aria-hidden>
                  <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                  <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
                </svg>
              )}
            </button>
          </div>

          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto] md:gap-10 md:pr-20 xl:gap-14 xl:pr-40">
            <div className="mx-auto w-full max-w-sm text-center md:ml-auto md:mr-0 md:text-right">
              <div key={key} className="min-h-[8.5rem] motion-safe:animate-[wt-caption_420ms_cubic-bezier(.32,.72,0,1)] md:min-h-0">
                <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-brand-black md:text-[2rem]">
                  {t(`${key}.title`)}
                </h3>
                {body !== `${key}.body` && <p className="mt-3 text-sm text-neutral-600 md:text-base">{body}</p>}
                {chips !== `${key}.chips` && (
                  <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-end">
                    {chips.split(",").map((chip) => (
                      <span key={chip} className="rounded-full bg-black/[0.06] px-3 py-1.5 text-xs font-bold text-neutral-700 md:text-sm">
                        {chip}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div aria-hidden className="mx-auto mt-6 h-0.5 w-40 rounded-full bg-black/10 md:mr-0">
                <div className="h-full rounded-full bg-brand-black transition-[width] duration-100 ease-linear" style={{ width: `${beatProgress * 100}%` }} />
              </div>

              <div className="mx-auto mt-6 hidden max-w-[340px] overflow-hidden rounded-2xl bg-white text-left shadow-lift md:block md:mr-0">
                <div className="bg-brand-black px-4 py-3 text-center font-display text-lg font-extrabold uppercase tracking-wide text-brand-yellow">
                  {t(`${c}.badge`)}
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-yellow">
                    <active.Icon className="h-4 w-4 text-brand-black" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-neutral-900">{t(`${c}.label`)}</p>
                    <p className="text-sm text-neutral-400 line-through decoration-red-500">{t(`${c}.was`)}</p>
                  </div>
                  <span className="flex-shrink-0 font-display text-sm font-extrabold text-brand-black">{t(`${c}.now`)}</span>
                </div>
              </div>
            </div>

            <div className="mx-auto w-[210px] [zoom:1.05] md:[zoom:1.15] xl:[zoom:1.3]">
              <PhoneBezel>
                <div key={key} className="h-full motion-safe:animate-[wt-screen_480ms_cubic-bezier(.32,.72,0,1)]">
                  {screen}
                </div>
              </PhoneBezel>
            </div>
          </div>

          <button
            type="button"
            onClick={next}
            aria-label={t("walkthrough.next")}
            className="absolute right-4 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-xl font-bold shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue md:grid md:right-6"
          >
            »
          </button>
          <div className="mt-6 flex justify-center md:hidden">
            <button type="button" onClick={next} className="min-h-11 rounded-full bg-white px-5 text-sm font-bold shadow-soft">
              {t("walkthrough.next")} »
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
