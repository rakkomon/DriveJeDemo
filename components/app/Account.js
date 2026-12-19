"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useAuth } from "@/lib/app/AuthContext";
import { useMyEnrolment } from "@/lib/app/enrolmentClient";
import { EnrolmentSummary } from "./StageDetails";
import SchoolPhoto from "./SchoolPhoto";
import { Panel, TitleBand, inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";

const pillLink =
  "inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900";

function DetailsForm({ auth, t }) {
  const nameId = useId();
  const phoneId = useId();
  const [fullName, setFullName] = useState(auth.profile?.fullName ?? "");
  const [phone, setPhone] = useState(auth.profile?.phone ?? "");
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    setFullName(auth.profile?.fullName ?? "");
    setPhone(auth.profile?.phone ?? "");
  }, [auth.profile?.fullName, auth.profile?.phone]);

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("saving");
    try {
      await auth.saveProfile({ fullName: fullName.trim(), phone: phone.trim() });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-2xl font-extrabold">{t("profile.account")}</h2>
      <div>
        <p className={labelClassName}>{t("profile.emailLabel")}</p>
        <p className="mt-1.5 font-bold">{auth.user.email}</p>
      </div>
      <div>
        <label htmlFor={nameId} className={labelClassName}>
          {t("profile.name")}
        </label>
        <input id={nameId} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClassName} />
      </div>
      <div>
        <label htmlFor={phoneId} className={labelClassName}>
          {t("profile.phone")}
        </label>
        <input
          id={phoneId}
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="012-345 6789"
          aria-describedby={`${phoneId}-hint`}
          className={inputClassName}
        />
        <p id={`${phoneId}-hint`} className="mt-1.5 text-xs text-neutral-600">
          {t("profile.phoneHint")}
        </p>
      </div>
      <button type="submit" disabled={status === "saving"} className={primaryButtonClassName}>
        {status === "saving" ? t("profile.saving") : t("profile.save")}
      </button>
      <p role="status" className="min-h-5 text-sm font-bold">
        {status === "saved" && t("profile.saved")}
        {status === "error" && <span className="text-red-600">{t("profile.saveError")}</span>}
      </p>
    </form>
  );
}

function EnrolmentCard({ t, enrolmentState }) {
  if (enrolmentState.status === "found") {
    return (
      <Panel>
        <EnrolmentSummary enrolment={enrolmentState.enrolment} t={t} compact />
        <Link href="/app/enrolment" className={`${pillLink} mt-6`}>
          {t("profile.enrolment.view")}
        </Link>
      </Panel>
    );
  }
  return (
    <Panel>
      <h2 className="font-display text-2xl font-extrabold">{t("profile.enrolment.title")}</h2>
      <p className="mt-3 leading-7">
        {enrolmentState.status === "loading" ? t("enrol.loading") : t("profile.enrolment.none")}
      </p>
      <Link href="/app#schools" className={`${pillLink} mt-5`}>
        {t("cta.findSchool")}
      </Link>
    </Panel>
  );
}

function SavedSchools({ t, ids, schools }) {
  const saved = ids.map((id) => schools.find((school) => school.id === id)).filter(Boolean);
  return (
    <Panel>
      <h2 className="font-display text-2xl font-extrabold">{t("profile.saved.title")}</h2>
      {saved.length === 0 ? (
        <p className="mt-3 leading-7">{t("profile.saved.none")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-black/10/10">
          {saved.map((school) => (
            <li key={school.id}>
              <Link href={`/app/schools/${school.id}`} className="flex items-center gap-3 py-3 hover:underline">
                <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-black/10">
                  <SchoolPhoto school={school} sizes="64px" />
                </span>
                <span>
                  <span className="block font-bold leading-tight">{school.name}</span>
                  <span className="text-sm text-neutral-600">{school.area}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function Account({ enrolmentState: injectedEnrolment, schools = [] }) {
  const { t } = useAppLanguage();
  const auth = useAuth();
  const liveEnrolment = useMyEnrolment(undefined, !injectedEnrolment);
  const enrolmentState = injectedEnrolment ?? liveEnrolment;

  if (auth.status === "loading") {
    return (
      <>
        <TitleBand>{t("profile.title")}</TitleBand>
        <section className="bg-brand-paper px-6 py-14 md:px-12">
          <p role="status" className="mx-auto max-w-6xl">
            {t("profile.loading")}
          </p>
        </section>
      </>
    );
  }

  if (auth.status === "signedOut") {
    return (
      <>
        <TitleBand>{t("profile.title")}</TitleBand>
        <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
          <div className="mx-auto max-w-6xl">
            <Panel className="max-w-xl">
              <h2 className="font-display text-2xl font-extrabold">{t("profile.signedOut.title")}</h2>
              <p className="mt-3 text-lg leading-8">{t("profile.signedOut.body")}</p>
              <Link href="/app/sign-in" className={`${pillLink} mt-6`}>
                {t("profile.signInCta")}
              </Link>
            </Panel>
          </div>
        </section>
      </>
    );
  }

  const prefs = auth.profile?.prefs;

  return (
    <>
      <TitleBand>{t("profile.title")}</TitleBand>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <Panel>
            <DetailsForm auth={auth} t={t} />
          </Panel>

          <div className="flex flex-col gap-8">
            <EnrolmentCard t={t} enrolmentState={enrolmentState} />

            <SavedSchools t={t} ids={auth.profile?.favourites ?? []} schools={schools} />

            <Panel>
              <h2 className="font-display text-2xl font-extrabold">{t("profile.match.title")}</h2>
              {prefs?.licenceClass ? (
                <p className="mt-3 leading-7">
                  {t("profile.match.summary", {
                    licence: t(`licence.${prefs.licenceClass}`),
                    areas: prefs.areas?.length ? prefs.areas.join(", ") : t("profile.match.anyArea"),
                  })}
                </p>
              ) : (
                <p className="mt-3 leading-7">{t("profile.match.none")}</p>
              )}
              <Link href="/app/onboarding" className={`${pillLink} mt-5`}>
                {t(prefs?.licenceClass ? "profile.match.edit" : "profile.match.go")}
              </Link>
            </Panel>

            <button
              type="button"
              onClick={() => auth.signOut()}
              className="self-start rounded-full border border-black/10 px-6 py-2.5 text-sm font-bold uppercase tracking-wide hover:bg-brand-black hover:text-brand-yellow"
            >
              {t("profile.signOut")}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
