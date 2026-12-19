"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getApprovedVideos } from "@/lib/learning/learningContentService";
import LearningEmptyState from "./LearningEmptyState";
import LearningIcon from "./LearningIcon";
import LearningPageHeading from "./LearningPageHeading";
import VideoCard from "./VideoCard";

export default function VideoLibrary() {
  const { t } = useLearningLanguage();
  const videos = getApprovedVideos();

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
      <Link href="/learning" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-learning-text-muted hover:text-learning-text">
        <LearningIcon name="arrowLeft" size={18} />
        {t("learning.common.back")}
      </Link>
      <div className="mt-5">
        <LearningPageHeading title={t("learning.videos.title")} description={t("learning.videos.description")} />
      </div>
      <section className="mt-8" aria-label={t("learning.videos.title")}>
        {videos.length === 0 ? (
          <LearningEmptyState
            icon="play"
            title={t("learning.videos.emptyTitle")}
            detail={t("learning.videos.emptyDetail")}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => <VideoCard key={video.id} video={video} />)}
          </div>
        )}
      </section>
    </div>
  );
}

