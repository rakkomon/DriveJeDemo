"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { validateLearnerProfile } from "@/lib/app/learnerProfile";
import { inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";

async function requestProfile(user, options = {}) {
  const token = await user.getIdToken();
  const response = await fetch("/api/learner/profile", {
    ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.code || data.error), data);
  return data;
}

export default function LearnerProfileGate({ user, children }) {
  if (!user) return children;
  return <ProfileStep key={user.uid} user={user}>{children}</ProfileStep>;
}

function ProfileStep({ user, children }) {
  const { t } = useAppLanguage();
  const id = useId();
  const [profile, setProfile] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [fullName, setFullName] = useState(user.displayName ?? "");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [fields, setFields] = useState({});
  const [error, setError] = useState(null);
  const [loadingError, setLoadingError] = useState(null);
  const [saving, setSaving] = useState(false);
  const submission = useRef(null);

  useEffect(() => {
    let active = true;
    requestProfile(user).then(data => {
      if (active) setProfile(data);
    }).catch(failure => {
      if (active) setLoadingError(failure.message);
    });
    return () => { active = false; };
  }, [user, attempt]);

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const payload = { fullName, phone, consentVersion: consent ? profile.consentVersion : null };
    const invalid = validateLearnerProfile(payload, profile.consentVersion);
    setFields(invalid);
    setError(null);
    if (Object.keys(invalid).length) return;
    const body = JSON.stringify(payload);
    if (submission.current?.body !== body) submission.current = { body, key: crypto.randomUUID() };
    setSaving(true);
    try {
      await requestProfile(user, {
        method: "POST", body,
        headers: { "Content-Type": "application/json", "Idempotency-Key": submission.current.key },
      });
      setProfile({ ...profile, profile: { complete: true } });
    } catch (failure) {
      if (failure.fields) setFields(failure.fields);
      else setError(failure.code === "rateLimited" ? "learner.rateLimited" : "learner.saveError");
    } finally {
      setSaving(false);
    }
  }

  if (profile?.profile?.complete) return children;
  if (loadingError) return <div>
    <p role="alert">{t(loadingError === "verifiedEmailRequired" ? "learner.verifiedEmailRequired" : "learner.loadError")}</p>
    <button type="button" className="underline" onClick={() => { setLoadingError(null); setAttempt(attempt + 1); }}>
      {t("learner.retry")}
    </button>
  </div>;
  if (!profile) return <p role="status">{t("profile.loading")}</p>;

  return <form onSubmit={save} className="space-y-4">
    <h2 className="font-display text-2xl font-extrabold">{t("learner.title")}</h2>
    {[
      { field: "fullName", label: "learner.name", value: fullName, update: setFullName, type: "text", autocomplete: "name" },
      { field: "phone", label: "learner.phone", value: phone, update: setPhone, type: "tel", autocomplete: "tel" },
    ].map(({ field, label, value, update, type, autocomplete }) => <div key={field}>
      <label className={labelClassName} htmlFor={`${id}-${field}`}>{t(label)}</label>
      <input id={`${id}-${field}`} className={inputClassName} type={type} autoComplete={autocomplete}
        value={value} onChange={event => update(event.target.value)}
        aria-invalid={Boolean(fields[field])} aria-describedby={fields[field] ? `${id}-${field}-error` : undefined} />
      {fields[field] && <p id={`${id}-${field}-error`} role="alert">{t(`learner.${fields[field]}`)}</p>}
    </div>)}
    <label className="flex items-start gap-2">
      <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}
        aria-invalid={Boolean(fields.consent)} aria-describedby={fields.consent ? `${id}-consent-error` : undefined} />
      <span>{t("learner.consent")} <Link className="underline" href="/app/profile/notice#terms" target="_blank">{t("learner.terms")}</Link>
        {" "}{t("learner.and")}{" "}<Link className="underline" href="/app/profile/notice#privacy" target="_blank">{t("learner.privacy")}</Link>.</span>
    </label>
    {fields.consent && <p id={`${id}-consent-error`} role="alert">{t(`learner.${fields.consent}`)}</p>}
    {error && <p role="alert">{t(error)}</p>}
    <button type="submit" disabled={saving} className={primaryButtonClassName}>
      {t(saving ? "learner.saving" : "learner.save")}
    </button>
  </form>;
}
