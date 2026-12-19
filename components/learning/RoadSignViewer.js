"use client";

import Image from "next/image";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";

export default function RoadSignViewer({ sign }) {
  const { language, t } = useLearningLanguage();
  const name = language === "bm" ? sign.officialNameBM : sign.officialNameEN;

  return (
    <div className="flex aspect-square max-h-72 w-full items-center justify-center rounded-[24px] bg-learning-surface-muted p-6">
      {sign.imageAsset ? (
        <Image
          src={sign.imageAsset}
          alt={name}
          width={240}
          height={240}
          className="max-h-full w-auto object-contain"
        />
      ) : (
        <div className="flex flex-col items-center gap-3 text-center text-learning-text-muted">
          <LearningIcon name="alert" size={32} />
          <span className="text-sm font-bold">{t("learning.roadSigns.missingImage")}</span>
        </div>
      )}
    </div>
  );
}

