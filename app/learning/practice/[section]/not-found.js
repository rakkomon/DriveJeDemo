"use client";
import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
export default function PracticeNotFound() {
  const { t } = useLearningLanguage();
  return <div className="mx-auto max-w-5xl p-8"><h1>{t("practice.notFound")}</h1><Link className="inline-flex min-h-11 items-center underline" href="/learning">{t("learning.common.back")}</Link></div>;
}
