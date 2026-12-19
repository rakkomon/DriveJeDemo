"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-black/10 bg-brand-paper px-6 py-10 md:px-12">
      <div className="mx-auto flex max-w-6xl items-center gap-4">
        <Image src="/logo-icon.png" alt="DriveJe!" width={40} height={40} className="h-10 w-10" />
        <div className="text-sm text-neutral-600">
          <p>
            {t("footer.contactLabel")}: contact@driveje.my
          </p>
          <p>
            © {new Date().getFullYear()} DriveJe! {t("footer.rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
