"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { readNextParam, readRememberedEmail, useAuth } from "@/lib/app/AuthContext";
import { Panel, TitleBand, inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";

// Landing page for the emailed sign-in link. If the link is opened on another device (so the email was not
// remembered here), the learner confirms the address before Firebase accepts the link.
export default function SignInFinish() {
  const { t } = useAppLanguage();
  const auth = useAuth();
  const router = useRouter();
  const emailId = useId();
  const [phase, setPhase] = useState("checking");
  const [email, setEmail] = useState("");

  async function complete(address) {
    setPhase("working");
    try {
      await auth.finishEmailLink(address, window.location.href);
      router.replace(readNextParam() ?? "/app/profile");
    } catch {
      setPhase("invalid");
    }
  }

  useEffect(() => {
    if (!auth.isEmailLink(window.location.href)) {
      setPhase("invalid");
      return;
    }
    const remembered = readRememberedEmail();
    if (remembered) complete(remembered);
    else setPhase("askEmail");
    // Runs once for the link this page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <TitleBand>{t("finish.title")}</TitleBand>
      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">
          <Panel className="max-w-md">
            {(phase === "checking" || phase === "working") && (
              <p role="status" className="text-lg">
                {t("finish.working")}
              </p>
            )}
            {phase === "askEmail" && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  complete(email.trim());
                }}
                className="space-y-4"
              >
                <p className="text-lg leading-8">{t("finish.askEmail")}</p>
                <div>
                  <label htmlFor={emailId} className={labelClassName}>
                    {t("signin.email")}
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={inputClassName}
                  />
                </div>
                <button type="submit" className={primaryButtonClassName}>
                  {t("finish.confirm")}
                </button>
              </form>
            )}
            {phase === "invalid" && (
              <>
                <p className="text-lg leading-8">{t("finish.invalid")}</p>
                <Link href="/app/sign-in" className={`${primaryButtonClassName} mt-6`}>
                  {t("finish.newLink")}
                </Link>
              </>
            )}
          </Panel>
        </div>
      </section>
    </>
  );
}
