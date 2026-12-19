"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningIcon from "./LearningIcon";

export default function LearningNavigation() {
  const pathname = usePathname();
  const { t } = useLearningLanguage();
  const modules = [
    { href: "/learning", key: "learning.navigation.overview", exact: true },
    ...["A", "B", "C"].map((section) => ({ href: `/learning/practice/${section.toLowerCase()}`, key: "practice.section", section, icon: "clipboard" })),
    { href: "/learning/theory", key: "notes.title", icon: "book" },
    { href: "/learning/colour-blindness", key: "learning.navigation.colour", icon: "eye" },
    { href: "/learning/road-signs", key: "learning.roadSigns.title", icon: "signs" },
    { href: "/learning/videos", key: "learning.videos.title", icon: "play" },
    { href: "/learning/mock-test", key: "learning.mock.title", icon: "clipboard" },
  ];

  return (
    <div className={`border-t border-black/10 bg-brand-yellow pt-6 ${pathname === "/learning" ? "" : "border-b border-black/10 pb-6"}`}>
      <nav
        aria-label={t("learning.navigation.label")}
        className="mx-auto flex max-w-5xl flex-nowrap items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-8"
      >
        {modules.map((module) => {
          const active = module.exact
            ? pathname === module.href
            : pathname.startsWith(module.href) ||
              (module.href === "/learning/colour-blindness" &&
                pathname.startsWith("/learning/colour-recognition"));
          return (
            <Link
              key={module.href}
              href={module.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-extrabold tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#000] ${
                active
                  ? "border border-black/15 bg-white text-brand-black shadow-soft"
                  : "border border-black/15 bg-white/40 text-brand-black backdrop-blur hover:bg-white"
              }`}
            >
              {module.icon && <LearningIcon name={module.icon} size={16} className="mr-2" />}
              {t(module.key, { section: module.section })}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

