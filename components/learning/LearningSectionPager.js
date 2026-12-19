"use client";

import { usePathname } from "next/navigation";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningPager from "./LearningPager";

const sections = [
  ["/learning", "learning.navigation.overview"],
  ["/learning/theory", "learning.theory.title"],
  ["/learning/colour-blindness", "learning.navigation.colour"],
  ["/learning/road-signs", "learning.roadSigns.title"],
  ["/learning/videos", "learning.videos.title"],
  ["/learning/mock-test", "learning.mock.title"],
];

export default function LearningSectionPager() {
  const pathname = usePathname();
  const { t } = useLearningLanguage();
  // Chapter pages have their own chapter pager, so do not duplicate it here.
  if (pathname.startsWith("/learning/theory/")) return null;
  const current = pathname === "/learning/colour-recognition" ? "/learning/colour-blindness" : pathname;
  const index = sections.findIndex(([href]) => href === current);
  const item = entry => entry && ({ href: entry[0], label: t(entry[1]) });
  if (current === "/learning/road-signs/practice") return <div className="mx-auto max-w-6xl px-5 pb-10 md:px-8"><LearningPager label={t("learning.navigation.label")} previous={item(sections[3])} /></div>;
  if (index < 0) return null;
  return <div className="mx-auto max-w-6xl px-5 pb-10 md:px-8"><LearningPager label={t("learning.navigation.label")} previous={item(sections[index - 1])} next={item(sections[index + 1])} /></div>;
}
