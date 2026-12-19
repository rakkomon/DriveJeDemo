"use client";

import Image from "next/image";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";

export default function VideoCard({ video }) {
  const { language, t } = useLearningLanguage();
  const title = language === "bm" ? video.titleBM : video.titleEN;
  const description = language === "bm" ? video.descriptionBM : video.descriptionEN;

  return (
    <article className="overflow-hidden rounded-[24px] border border-learning-border bg-white shadow-[0_2px_12px_rgba(17,24,39,0.05)]">
      <div className="relative aspect-video bg-learning-text">
        {video.thumbnail ? (
          <Image src={video.thumbnail} alt="" fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-brand-yellow">
            <LearningIcon name="play" size={40} />
          </div>
        )}
      </div>
      <div className="p-5">
        <h2 className="font-display text-xl font-extrabold text-learning-text">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-learning-text-muted">{description}</p>
        <p className="mt-3 text-xs font-bold text-learning-text-soft">
          {t("learning.videos.duration", { duration: video.duration })}
        </p>
        <a
          href={video.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold transition-[background-color,transform] duration-100 hover:bg-brand-yellow active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
        >
          {t("learning.videos.watch")}
          <LearningIcon name="arrowRight" size={18} />
        </a>
        <p className="mt-2 text-center text-xs text-learning-text-soft">{t("learning.videos.externalNotice")}</p>
      </div>
    </article>
  );
}

