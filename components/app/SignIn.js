"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { readNextParam, useAuth } from "@/lib/app/AuthContext";
import {
  GoogleMark,
  Panel,
  TitleBand,
  inputClassName,
  labelClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "./BookingForm";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignedIn({ email, t }) {
  const router = useRouter();
  useEffect(() => {
    const next = readNextParam();
    if (next) router.replace(next);
  }, [router]);
  return <>
    <p className="text-lg">{t("signin.already", { email })}</p>
    <Link href="/app/profile" className={`${primaryButtonClassName} mt-6`}>{t("signin.toAccount")}</Link>
  </>;
}

export default function SignIn() {
  const { t } = useAppLanguage();
  const auth = useAuth();
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  async function handleEmail(event) {
    event.preventDefault();
    setError(null);
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("signin.error.email");
      return;
    }
    setStatus("sending");
    try {
      await auth.sendEmailLink(email.trim(), readNextParam());
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError("signin.error.generic");
    }
  }

  async function handleGoogle() {
    setError(null);
    try {
      await auth.signInWithGoogle();
    } catch (caught) {
      const closed = caught?.code === "auth/popup-closed-by-user" || caught?.code === "auth/cancelled-popup-request";
      setError(closed ? "signin.error.popup" : "signin.error.generic");
    }
  }

  let body;
  if (auth.status === "loading") {
    body = <p role="status">{t("profile.loading")}</p>;
  } else if (auth.status === "signedIn") {
    body = <SignedIn email={auth.user.email} t={t} />;
  } else if (status === "sent") {
    body = (
      <>
        <h2 className="font-display text-2xl font-extrabold">{t("signin.sent.title")}</h2>
        <p className="mt-3 text-lg leading-8">{t("signin.sent.body", { email: email.trim() })}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-6 text-sm font-bold underline underline-offset-4"
        >
          {t("signin.sent.again")}
        </button>
      </>
    );
  } else {
    body = (
      <>
        <p className="text-lg leading-8">{t("signin.body")}</p>
        <form onSubmit={handleEmail} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor={emailId} className={labelClassName}>
              {t("signin.email")}
            </label>
            <input
              id={emailId}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className={inputClassName}
            />
          </div>
          <button type="submit" disabled={status === "sending"} className={primaryButtonClassName}>
            {status === "sending" ? t("signin.sending") : t("signin.send")}
          </button>
        </form>

        <p className="my-5 flex items-center gap-3 text-sm font-bold text-neutral-500">
          <span className="h-0.5 flex-1 bg-neutral-200" />
          {t("signin.or")}
          <span className="h-0.5 flex-1 bg-neutral-200" />
        </p>

        <button type="button" onClick={handleGoogle} className={secondaryButtonClassName}>
          <GoogleMark />
          {t("signin.google")}
        </button>
      </>
    );
  }

  return (
    <>
      <TitleBand>{t("signin.title")}</TitleBand>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">
          <Panel className="max-w-md">
            {body}
            {error && (
              <p role="alert" className="mt-4 text-sm font-medium text-red-600">
                {t(error)}
              </p>
            )}
          </Panel>
        </div>
      </section>
    </>
  );
}
