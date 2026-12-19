"use client";

import Link from "next/link";
import PilotEnrolFlow from "./PilotEnrolFlow";
import { useEffect, useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useAuth } from "@/lib/app/AuthContext";
import { MIN_AGE, SCHEDULE_CHOICES, validateDetails } from "@/lib/app/enrolment";
import { reserveEnrolment as defaultReserve } from "@/lib/app/enrolmentClient";
import { formatRinggit, quote } from "@/lib/app/pricing";
import { TEST_PAYMENTS } from "@/lib/launchDate";
import WaitlistForm from "../WaitlistForm";
import AppIcon from "./AppIcon";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";
import { Panel, inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";

const STEP_FIELDS = { 2: ["fullName", "phone", "dateOfBirth", "preferredTimes", "note"], 3: ["acceptedRefundPolicy"] };

function Band({ t, step, school }) {
  return (
    <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-12 md:px-12 md:py-16">
      <PhotoBackdrop src={PHOTOS.learner} priority position="center 68%" />
      <div className="relative mx-auto max-w-3xl">
        <p className="font-bold">{school.name}</p>
        {step && (
          <>
            <p className="mt-4 text-sm font-bold">{t("enrol.step", { step })}</p>
            <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full border border-black/10 bg-brand-paper">
              <div className="h-full bg-brand-black transition-[width] duration-300" style={{ width: `${(step / 3) * 100}%` }} />
            </div>
          </>
        )}
        <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1] tracking-tight md:text-5xl">
          {step ? t(`enrol.step${step}`) : t("enrol.title")}
        </h1>
      </div>
    </section>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-red-600">
      {message}
    </p>
  );
}

export default function EnrolFlow(props) {
  if (props.pkg.schemaVersion === 2) return <PilotEnrolFlow {...props} />;
  return <LegacyEnrolFlow {...props} />;
}

function LegacyEnrolFlow({ school, pkg, addClass, reserve = defaultReserve, today, testPayments = TEST_PAYMENTS }) {
  const { t } = useAppLanguage();
  const auth = useAuth();
  const id = useId();
  const [step, setStep] = useState(1);
  const [details, setDetails] = useState({
    fullName: "",
    phone: "",
    dateOfBirth: "",
    preferredTimes: [],
    note: "",
    acceptedRefundPolicy: false,
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [submitError, setSubmitError] = useState(null);
  const price = quote(pkg, { addClass });
  // A demo school takes every step as a guest and ends on the demo screen: nothing is sent, saved or charged.
  const demo = Boolean(school.demo);
  const showTestPayments = testPayments && !demo;

  // Prefill from the account and the match answers once they're known.
  useEffect(() => {
    if (auth.status !== "signedIn") return;
    setDetails((previous) => ({
      ...previous,
      fullName: previous.fullName || auth.profile?.fullName || "",
      phone: previous.phone || auth.profile?.phone || "",
      dateOfBirth: previous.dateOfBirth || auth.profile?.dateOfBirth || "",
      preferredTimes: previous.preferredTimes.length ? previous.preferredTimes : auth.profile?.prefs?.schedule ?? [],
    }));
  }, [auth.status, auth.profile]);

  const set = (key) => (event) => setDetails((previous) => ({ ...previous, [key]: event.target.value }));
  const toggleTime = (time) =>
    setDetails((previous) => ({
      ...previous,
      preferredTimes: previous.preferredTimes.includes(time)
        ? previous.preferredTimes.filter((existing) => existing !== time)
        : [...previous.preferredTimes, time],
    }));

  function stepErrors(forStep) {
    const all = validateDetails(details, pkg.licenceClass, today ?? new Date());
    return Object.fromEntries(Object.entries(all).filter(([field]) => STEP_FIELDS[forStep].includes(field)));
  }

  function next() {
    if (step === 2) {
      const found = stepErrors(2);
      setErrors(found);
      if (Object.keys(found).length) return;
    }
    setStep(step + 1);
  }

  async function submit(testPayment = false) {
    const found = stepErrors(3);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (demo) {
      setStatus("demo");
      return;
    }
    setStatus(testPayment ? "paying" : "submitting");
    setSubmitError(null);
    try {
      await reserve(auth.user, {
        schoolId: school.id,
        packageId: pkg.id,
        addClass: price.addClass,
        details,
        ...(testPayment ? { testPayment: true } : {}),
      });
      setStatus(testPayment ? "paid" : "done");
    } catch (error) {
      setStatus("idle");
      if (error.code === "invalidDetails" && error.fields) {
        setErrors(error.fields);
        setStep(2);
      } else if (error.code === "alreadyEnrolled") setSubmitError("enrol.error.alreadyEnrolled");
      else if (error.code === "bookingClosed") setSubmitError("enrol.error.closed");
      else setSubmitError("enrol.error.server");
    }
  }

  const describe = (field) => (errors[field] ? `${id}-${field}-error` : undefined);
  const section = (children) => (
    <section className="bg-brand-paper px-6 py-12 md:px-12 md:py-16">
      <div className="mx-auto max-w-3xl">{children}</div>
    </section>
  );

  if (status === "demo") {
    return (
      <>
        <Band t={t} school={school} />
        {section(
          <Panel className="max-w-xl">
            <span className="inline-flex rounded-full bg-brand-black px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-yellow">
              {t("demo.badge")}
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold">{t("demo.done.title")}</h2>
            <p className="mt-3 text-lg leading-8">{t("demo.done.body", { school: school.name })}</p>
            <div className="mt-6">
              <WaitlistForm />
            </div>
            <Link href="/app" className="mt-6 inline-block text-sm font-bold underline underline-offset-4">
              {t("demo.done.back")}
            </Link>
          </Panel>
        )}
      </>
    );
  }

  if (!demo && auth.status === "loading") {
    return (
      <>
        <Band t={t} school={school} />
        {section(<p role="status">{t("enrol.loading")}</p>)}
      </>
    );
  }

  if (!demo && auth.status === "signedOut") {
    const next = typeof window === "undefined" ? "/app" : `${window.location.pathname}${window.location.search}`;
    return (
      <>
        <Band t={t} school={school} />
        {section(
          <Panel className="max-w-xl">
            <h2 className="font-display text-2xl font-extrabold">{t("enrol.signIn.title")}</h2>
            <p className="mt-3 text-lg leading-8">{t("enrol.signIn.body")}</p>
            <Link href={`/app/sign-in?next=${encodeURIComponent(next)}`} className={`${primaryButtonClassName} mt-6`}>
              {t("enrol.signIn.cta")}
            </Link>
          </Panel>
        )}
      </>
    );
  }

  if (status === "done" || status === "paid") {
    const paid = status === "paid";
    return (
      <>
        <Band t={t} school={school} />
        {section(
          <Panel className="max-w-xl">
            <h2 className="font-display text-3xl font-extrabold">{t(paid ? "enrol.paid.title" : "enrol.done.title")}</h2>
            <p className="mt-3 text-lg leading-8">{t(paid ? "enrol.paid.body" : "enrol.done.body", { school: school.name })}</p>
            {paid && <p className="mt-2 font-bold">{t("enrol.paid.next")}</p>}
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-black/10 bg-brand-yellow px-4 py-1.5 text-sm font-bold">
              {t(paid ? "payment.paid" : "payment.reserved")}: {formatRinggit(price.total)}
            </p>
            <Link href="/app/enrolment" className={`${primaryButtonClassName} mt-6`}>
              {t("enrol.done.cta")}
            </Link>
          </Panel>
        )}
      </>
    );
  }

  return (
    <>
      <Band t={t} step={step} school={school} />
      {section(
        <>
          {step === 1 && (
            <Panel>
              <p className="text-sm font-bold text-neutral-600">{t(`licence.${pkg.licenceClass}`)}</p>
              <h2 className="font-display text-2xl font-extrabold">{pkg.name}</h2>
              {price.addClass && <p className="mt-1 text-sm font-bold">{t("enrol.package.addClass")}</p>}
              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt>{t("school.schoolPrice")}</dt>
                  <dd className="font-bold">{formatRinggit(price.schoolPrice)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>{t("school.serviceFee")}</dt>
                  <dd className="font-bold">{formatRinggit(price.serviceFee)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-black/10 pt-3 text-base">
                  <dt className="font-bold">{t("school.total")}</dt>
                  <dd className="font-display text-xl font-extrabold">{formatRinggit(price.total)}</dd>
                </div>
              </dl>
              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-brand-yellow px-4 py-3 text-sm font-bold">
                <AppIcon name="check" size={16} className="mt-0.5 shrink-0" />
                {t("enrol.package.payOnce")}
              </p>
              <Link href={`/app/schools/${school.id}`} className="mt-5 inline-block text-sm font-bold underline underline-offset-4">
                {t("enrol.package.change")}
              </Link>
            </Panel>
          )}

          {step === 2 && (
            <Panel>
              <p className="leading-7 text-neutral-700">{t("enrol.details.body")}</p>
              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor={`${id}-name`} className={labelClassName}>{t("enrol.name")}</label>
                  <input id={`${id}-name`} autoComplete="name" value={details.fullName} onChange={set("fullName")} aria-invalid={Boolean(errors.fullName)} aria-describedby={describe("fullName")} className={inputClassName} />
                  <FieldError id={`${id}-fullName-error`} message={errors.fullName && t(errors.fullName)} />
                </div>
                <div>
                  <label htmlFor={`${id}-phone`} className={labelClassName}>{t("enrol.phone")}</label>
                  <input id={`${id}-phone`} type="tel" autoComplete="tel" placeholder="012-345 6789" value={details.phone} onChange={set("phone")} aria-invalid={Boolean(errors.phone)} aria-describedby={describe("phone")} className={inputClassName} />
                  <FieldError id={`${id}-phone-error`} message={errors.phone && t(errors.phone)} />
                </div>
                <div>
                  <label htmlFor={`${id}-dob`} className={labelClassName}>{t("enrol.dob")}</label>
                  <input id={`${id}-dob`} type="date" autoComplete="bday" value={details.dateOfBirth} onChange={set("dateOfBirth")} aria-invalid={Boolean(errors.dateOfBirth)} aria-describedby={`${id}-dob-hint ${describe("dateOfBirth") ?? ""}`} className={inputClassName} />
                  <p id={`${id}-dob-hint`} className="mt-1.5 text-xs text-neutral-600">{t("enrol.dobHint", { age: MIN_AGE[pkg.licenceClass] })}</p>
                  <FieldError id={`${id}-dateOfBirth-error`} message={errors.dateOfBirth && t(errors.dateOfBirth)} />
                </div>
                <fieldset aria-describedby={describe("preferredTimes")}>
                  <legend className={labelClassName}>{t("enrol.times")}</legend>
                  <p className="mt-1 text-xs text-neutral-600">{t("enrol.timesHint")}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {SCHEDULE_CHOICES.map((time) => {
                      const on = details.preferredTimes.includes(time);
                      return (
                        <button
                          key={time}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggleTime(time)}
                          className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl border border-black/10 px-4 text-left text-sm font-bold ${on ? "bg-brand-yellow" : "bg-white"}`}
                        >
                          {t(`match.schedule.${time}`)}
                          {on && <AppIcon name="check" size={16} />}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError id={`${id}-preferredTimes-error`} message={errors.preferredTimes && t(errors.preferredTimes)} />
                </fieldset>
                <div>
                  <label htmlFor={`${id}-note`} className={labelClassName}>{t("enrol.note")}</label>
                  <textarea id={`${id}-note`} rows={3} maxLength={500} value={details.note} onChange={set("note")} className={inputClassName} />
                  <FieldError id={`${id}-note-error`} message={errors.note && t(errors.note)} />
                </div>
              </div>
            </Panel>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-6">
              <Panel>
                <h2 className="font-display text-2xl font-extrabold">{t("enrol.reserve.title")}</h2>
                <p className="mt-3 leading-7">{t("enrol.reserve.body", { school: school.name })}</p>
                <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-brand-yellow px-5 py-4">
                  <span className="font-bold">{t("enrol.reserve.full")}</span>
                  <span className="font-display text-2xl font-extrabold">{formatRinggit(price.total)}</span>
                </div>
                <p className="mt-3 text-sm text-neutral-700">{t("enrol.reserve.later")}</p>
                <h3 className="mt-6 font-display text-lg font-extrabold">{t("enrol.next.title")}</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
                  <li>{t("enrol.next.1", { school: school.name })}</li>
                  <li>{t("enrol.next.2")}</li>
                  <li>{t("enrol.next.3")}</li>
                </ol>
                {demo && (
                  <p className="mt-5 rounded-2xl border border-dashed border-black/25 px-4 py-3 text-sm font-bold">{t("demo.step3")}</p>
                )}
                {showTestPayments && (
                  <div className="mt-5 rounded-2xl border border-dashed border-black/25 px-4 py-3">
                    <p className="text-sm font-bold">{t("pay.test.badge")}</p>
                    <p className="mt-1 text-sm text-neutral-700">{t("pay.test.body")}</p>
                  </div>
                )}
              </Panel>
              <Panel>
                <h3 className="font-display text-xl font-extrabold">{t("refund.title")}</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">
                  <li>{t("refund.1")}</li>
                  <li>{t("refund.2")}</li>
                  <li>{t("refund.3")}</li>
                </ul>
                <p className="mt-3 text-xs font-bold text-neutral-600">{t("refund.draft")}</p>
                <p className="mt-4 rounded-2xl bg-brand-paper px-4 py-3 text-sm leading-6 text-neutral-800">{t("enrol.consent", { school: school.name })}</p>
                <label className="mt-5 flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={details.acceptedRefundPolicy}
                    onChange={(event) => setDetails((previous) => ({ ...previous, acceptedRefundPolicy: event.target.checked }))}
                    aria-describedby={describe("acceptedRefundPolicy")}
                    className="mt-1 h-5 w-5 shrink-0 accent-brand-black"
                  />
                  <span className="font-bold">{t("refund.accept")}</span>
                </label>
                <FieldError id={`${id}-acceptedRefundPolicy-error`} message={errors.acceptedRefundPolicy && t(errors.acceptedRefundPolicy)} />
              </Panel>
            </div>
          )}

          {submitError && (
            <p role="alert" className="mt-6 text-sm font-medium text-red-600">
              {t(submitError)}{" "}
              {submitError === "enrol.error.alreadyEnrolled" && (
                <Link href="/app/enrolment" className="font-bold underline">{t("sub.enrolment")}</Link>
              )}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            {step > 1 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/10 px-5 text-sm font-bold hover:bg-brand-black hover:text-brand-yellow">
                <AppIcon name="arrowLeft" size={16} /> {t("enrol.back")}
              </button>
            ) : (
              <span />
            )}
            {step < 3 ? (
              <button type="button" onClick={next} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-black px-7 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900">
                {t("enrol.continue")} <AppIcon name="arrowRight" size={16} />
              </button>
            ) : showTestPayments ? (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => submit(false)} disabled={status !== "idle"} className="min-h-11 rounded-full px-4 text-sm font-bold underline underline-offset-4 disabled:opacity-60">
                  {status === "submitting" ? t("enrol.submitting") : t("pay.orReserve")}
                </button>
                <button type="button" onClick={() => submit(true)} disabled={status !== "idle"} className="inline-flex min-h-12 items-center rounded-full bg-brand-black px-7 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900 disabled:opacity-60">
                  {status === "paying" ? t("pay.test.paying") : `${t("pay.test.cta")} ${formatRinggit(price.total)}`}
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => submit(false)} disabled={status === "submitting"} className="inline-flex min-h-12 items-center rounded-full bg-brand-black px-7 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900 disabled:opacity-60">
                {status === "submitting" ? t("enrol.submitting") : t("enrol.submit")}
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
