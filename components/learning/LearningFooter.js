"use client";

import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";

export default function LearningFooter() {
  const { t } = useLearningLanguage();

  return (
    <footer className="border-t border-black/10 bg-brand-paper px-6 py-8 md:px-12">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 text-sm text-neutral-600 md:flex-row md:items-center md:justify-between">
        <div>
          <p>{t("learning.footer.contact")}: contact@driveje.my</p>
          <p>© {new Date().getFullYear()} DriveJe! {t("learning.footer.rights")}</p>
        </div>
      </div>
    </footer>
  );
}
