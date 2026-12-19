"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useMyEnrolment } from "@/lib/app/enrolmentClient";
import AppIcon from "./AppIcon";

// Once a learner has an enrolment, the booking home leads with where they are instead of making them dig for it.
export default function EnrolledBanner() {
  const { t } = useAppLanguage();
  const { status, enrolment } = useMyEnrolment();
  if (status !== "found") return null;

  return (
    <Link
      href="/app/enrolment"
      className="group block border-b border-black/10 bg-brand-paper px-6 py-4 transition-colors hover:bg-white md:px-12"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <p className="text-sm md:text-base">
          <span className="font-display font-extrabold">{t("home.enrolled.title")}: </span>
          {t("home.enrolled.body", {
            school: enrolment.schoolName,
            package: enrolment.packageName,
            milestone: t(`milestone.${enrolment.milestone}`),
          })}
        </p>
        <AppIcon name="arrowRight" size={20} className="shrink-0 transition group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
