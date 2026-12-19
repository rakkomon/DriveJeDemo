"use client";

import { useRef } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import AppIcon from "./AppIcon";
import SchoolCard from "./SchoolCard";

// A titled, horizontally scrolling row of school cards with arrow buttons on wider screens.
export default function SchoolRow({ title, schools, group }) {
  const { t } = useAppLanguage();
  const scroller = useRef(null);
  const scroll = (direction) =>
    scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section aria-label={title} className="mt-14 first:mt-0">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h2>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => scroll(-1)} aria-label={t("rows.prev")} className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white hover:bg-brand-yellow">
            <AppIcon name="chevronLeft" size={18} />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={t("rows.next")} className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white hover:bg-brand-yellow">
            <AppIcon name="chevronRight" size={18} />
          </button>
        </div>
      </div>
      <ul
        ref={scroller}
        className="-mx-6 mt-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-6 pb-4 pt-1 [scrollbar-width:none] md:-mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {schools.map((school) => (
          <li key={school.id} className="flex w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-[calc((100%-4.5rem)/4)]">
            <SchoolCard school={school} group={group} />
          </li>
        ))}
      </ul>
    </section>
  );
}
