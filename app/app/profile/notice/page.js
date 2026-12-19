"use client";

import { useAppLanguage } from "@/lib/app/AppLanguageContext";

export default function LearnerNoticePage() {
  const { t } = useAppLanguage();
  return <article className="mx-auto max-w-2xl space-y-8 px-6 py-12">
    <section id="terms">
      <h1 className="font-display text-3xl font-bold">{t("learner.terms")}</h1>
      <p className="mt-3">{t("learner.termsBody")}</p>
    </section>
    <section id="privacy">
      <h2 className="font-display text-2xl font-bold">{t("learner.privacy")}</h2>
      <p className="mt-3">{t("learner.privacyBody")}</p>
    </section>
  </article>;
}
