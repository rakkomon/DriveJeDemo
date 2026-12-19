"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useMyEnrolment } from "@/lib/app/enrolmentClient";
import { Panel, TitleBand } from "./BookingForm";
import { PHOTOS } from "../PhotoBackdrop";

const pillLink =
  "inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900";

// Lessons are entered by the DriveJe team once the school schedules them (admin step); until then the learner sees
// the times they asked for.
export default function Schedule({ state: injected }) {
  const { language, t } = useAppLanguage();
  const live = useMyEnrolment(undefined, !injected);
  const { status, enrolment } = injected ?? live;
  const upcoming = (enrolment?.lessons ?? []).filter((lesson) => lesson.startsAt && lesson.startsAt >= new Date());

  let body;
  if (status === "loading") body = <p role="status">{t("enrol.loading")}</p>;
  else if (status === "signedOut")
    body = (
      <Panel className="max-w-xl">
        <p className="text-lg">{t("schedule.signIn")}</p>
        <Link href="/app/sign-in?next=%2Fapp%2Fschedule" className={`${pillLink} mt-5`}>{t("profile.signInCta")}</Link>
      </Panel>
    );
  else if (status === "found")
    body = (
      <Panel className="max-w-xl">
        <h2 className="font-display text-2xl font-extrabold">{enrolment.schoolName}</h2>
        <p className="mt-4 font-bold">{t("schedule.preferred")}</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {enrolment.preferredTimes.map((time) => (
            <li key={time} className="rounded-full border border-black/10 bg-brand-yellow px-3 py-1 text-sm font-bold">
              {t(`match.schedule.${time}`)}
            </li>
          ))}
        </ul>
        {upcoming.length > 0 ? (
          <>
            <h3 className="mt-6 font-display text-lg font-extrabold">{t("schedule.upcoming")}</h3>
            <ul className="mt-2 divide-y divide-black/10">
              {upcoming.map((lesson) => (
                <li key={lesson.id} className="py-3">
                  <p className="font-bold">{t(`lesson.${lesson.type}`)}</p>
                  <p className="text-sm text-neutral-600">
                    {lesson.startsAt.toLocaleString(language === "bm" ? "ms-MY" : "en-MY", {
                      timeZone: "Asia/Kuala_Lumpur",
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    {" · "}
                    {t("schedule.hours", { hours: lesson.durationMin / 60 })}
                    {lesson.instructor && ` · ${t("schedule.with", { instructor: lesson.instructor })}`}
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-5 leading-7 text-neutral-700">{t("schedule.noLessons")}</p>
        )}
      </Panel>
    );
  else
    body = (
      <Panel className="max-w-xl">
        <h2 className="font-display text-2xl font-extrabold">{t("stageDetails.none.title")}</h2>
        <p className="mt-3 leading-7">{t("schedule.empty")}</p>
        <Link href="/app#schools" className={`${pillLink} mt-5`}>{t("cta.findSchool")}</Link>
      </Panel>
    );

  return (
    <>
      <TitleBand photo={PHOTOS.instructor} position="center 30%">{t("schedule.title")}</TitleBand>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">{body}</div>
      </section>
    </>
  );
}
