"use client";

import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";

const STAGES = [1, 2, 3, 4];

// The four parts of getting a licence are a real sequence, so they are numbered. Payment is one up-front amount; the
// school confirms each part as the learner gets through it.
export default function StagesBand() {
  const { t } = useAppLanguage();

  return (
    <section className="relative overflow-hidden bg-brand-yellow px-6 py-20 md:px-12 md:py-28">
      <PhotoBackdrop src={PHOTOS.coastHighway} wash="full" />
      <div className="relative mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t("stages.title")}
          </h2>
          <p className="mt-4 text-lg text-neutral-800">{t("stages.body")}</p>
        </div>

        <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage) => (
            <li key={stage} className="flex flex-col rounded-3xl border border-white/50 bg-white/30 p-6">
              <span className="font-display text-5xl font-extrabold leading-none">{stage}</span>
              <h3 className="mt-5 font-display text-xl font-extrabold">{t(`stage.${stage}`)}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-neutral-800">{t(`stage.${stage}.detail`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
