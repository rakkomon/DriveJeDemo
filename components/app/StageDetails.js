"use client";

import Link from "next/link";
import PilotBookingStatus from "./PilotBookingStatus";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { journey, journeyProgress } from "@/lib/app/enrolment";
import { useMyEnrolment } from "@/lib/app/enrolmentClient";
import { formatRinggit } from "@/lib/app/pricing";
import AppIcon from "./AppIcon";
import { Panel, TitleBand } from "./BookingForm";

const pillLink =
  "inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900";

// The payment's state for display; "none" when there's no payment record.
function paymentState(enrolment) {
  return enrolment.payment?.status ?? "none";
}

export function EnrolmentSummary({ enrolment, t, compact = false }) {
  if (enrolment.schemaVersion === 2) return <PilotBookingStatus enrolment={enrolment} />;
  const progress = journeyProgress(enrolment.milestone);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-black px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-yellow">
          {t(`status.${enrolment.status}`)}
        </span>
        <span className="rounded-full border border-black/10 bg-brand-yellow px-3 py-0.5 text-xs font-bold">
          {t(`payment.${paymentState(enrolment)}`)}
        </span>
      </div>
      <h2 className={`mt-4 font-display font-extrabold leading-tight ${compact ? "text-xl" : "text-2xl md:text-3xl"}`}>{enrolment.schoolName}</h2>
      <p className="mt-1 font-bold text-neutral-700">
        {t(`licence.${enrolment.licenceClass}`)}, {enrolment.packageName}
      </p>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-neutral-500">{t("stageDetails.next")}</dt>
          <dd className="mt-1 font-bold">{t(`milestone.${enrolment.milestone}`)}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-neutral-500">{t("school.total")}</dt>
          <dd className="mt-1 font-bold">{formatRinggit(enrolment.allInPrice)}</dd>
        </div>
      </dl>
      <div className="mt-5">
        <p className="flex justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
          <span>{t("stageDetails.progress")}</span>
          <span>{progress}%</span>
        </p>
        <div
          role="progressbar"
          aria-label={t("stageDetails.progress")}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-3 overflow-hidden rounded-full border border-black/10 bg-brand-paper"
        >
          <div className="h-full bg-brand-black" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function StageDetails({ state: injected }) {
  const { t } = useAppLanguage();
  const live = useMyEnrolment(undefined, !injected);
  const { status, enrolment } = injected ?? live;

  let body;
  if (status === "loading") body = <p role="status">{t("enrol.loading")}</p>;
  else if (status === "signedOut")
    body = (
      <Panel className="max-w-xl">
        <h2 className="font-display text-2xl font-extrabold">{t("profile.signedOut.title")}</h2>
        <Link href="/app/sign-in?next=%2Fapp%2Fenrolment" className={`${pillLink} mt-5`}>{t("profile.signInCta")}</Link>
      </Panel>
    );
  else if (status === "error") body = <p role="alert">{t("stageDetails.error")}</p>;
  else if (status === "none")
    body = (
      <Panel className="max-w-xl">
        <h2 className="font-display text-2xl font-extrabold">{t("stageDetails.none.title")}</h2>
        <p className="mt-3 leading-7">{t("stageDetails.none.body")}</p>
        <Link href="/app#schools" className={`${pillLink} mt-5`}>{t("cta.findSchool")}</Link>
      </Panel>
    );
  else
    body = (
      <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,24rem)]">
        <div className="flex flex-col gap-8">
          <Panel>
            <EnrolmentSummary enrolment={enrolment} t={t} />
          </Panel>

          <section aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="font-display text-2xl font-extrabold">{t("stageDetails.timeline")}</h2>
            <ol className="mt-4 grid gap-2">
              {journey(enrolment).map(({ milestone, state }, index) => (
                <li
                  key={milestone}
                  className={`flex items-center gap-4 rounded-2xl border border-black/10 px-5 py-3 ${
                    state === "current" ? "bg-white font-bold shadow-soft" : state === "done" ? "bg-brand-paper" : "bg-brand-paper text-neutral-500"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      state === "done" ? "bg-brand-black text-brand-yellow" : state === "current" ? "bg-brand-yellow" : "border border-black/15"
                    }`}
                  >
                    {state === "done" ? <AppIcon name="check" size={16} /> : index + 1}
                  </span>
                  <span className="flex-1">{t(`milestone.${milestone}`)}</span>
                  {state !== "upcoming" && <span className="text-xs font-bold text-neutral-600">{t(`journey.${state}`)}</span>}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-neutral-700">{t("stageDetails.timelineNote")}</p>
          </section>
        </div>

        <aside className="flex h-fit flex-col gap-6 lg:sticky lg:top-24">
          <Panel>
            <h2 className="font-display text-xl font-extrabold">{t("stageDetails.payments")}</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt>{enrolment.addClass ? t("school.addClass.applied") : t("school.schoolPrice")}</dt>
                <dd className="font-bold">{formatRinggit(enrolment.schoolPrice)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>{t("school.serviceFee")}</dt>
                <dd className="font-bold">{formatRinggit(enrolment.serviceFee)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-black/10 pt-3">
                <dt className="font-bold">{t("school.total")}</dt>
                <dd className="font-display text-lg font-extrabold">{formatRinggit(enrolment.allInPrice)}</dd>
              </div>
            </dl>
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-bold">
              <AppIcon name={paymentState(enrolment) === "paid" ? "check" : "clock"} size={16} />
              {t(`payment.${paymentState(enrolment)}`)}
              {enrolment.payment?.method === "test" && (
                <span className="rounded-full border border-black/10 px-2 text-xs">{t("payment.method.test")}</span>
              )}
            </p>
          </Panel>
          <Panel>
            <h2 className="font-display text-xl font-extrabold">{t("stageDetails.preferredTimes")}</h2>
            <ul className="mt-3 space-y-1 font-bold">
              {enrolment.preferredTimes.map((time) => (
                <li key={time}>{t(`match.schedule.${time}`)}</li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="font-display text-xl font-extrabold">{t("refund.title")}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">
              <li>{t("refund.1")}</li>
              <li>{t("refund.2")}</li>
              <li>{t("refund.3")}</li>
            </ul>
          </Panel>
        </aside>
      </div>
    );

  return (
    <>
      <TitleBand>{t("stageDetails.title")}</TitleBand>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">{body}</div>
      </section>
    </>
  );
}
