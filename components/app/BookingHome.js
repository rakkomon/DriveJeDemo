"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { fromPrice } from "@/lib/app/pricing";
import RoadTraffic from "../RoadTraffic";
import AppIcon from "./AppIcon";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";
import CompareBar from "./CompareBar";
import EnrolledBanner from "./EnrolledBanner";
import SchoolCard from "./SchoolCard";
import SchoolRow from "./SchoolRow";
import { homeRows } from "@/lib/app/schoolInfo";
import StagesBand from "./StagesBand";

export function filterSchools(schools, { query, group, area, sort }) {
  const needle = query.trim().toLowerCase();
  const matches = schools.filter((school) => {
    if (area && school.area !== area) return false;
    if (!needle) return true;
    return `${school.name} ${school.area} ${school.address}`.toLowerCase().includes(needle);
  });

  // Schools without a package in the chosen licence group sink to the end whatever the sort.
  return [...matches].sort((a, b) => {
    const priceA = fromPrice(a, group);
    const priceB = fromPrice(b, group);
    if ((priceA === null) !== (priceB === null)) return priceA === null ? 1 : -1;
    if (sort === "rating") return (b.google?.rating||0) - (a.google?.rating||0) || (b.google?.count||0) - (a.google?.count||0);
    return (priceA ?? 0) - (priceB ?? 0);
  });
}

const selectClassName =
  "min-h-11 rounded-full border border-black/10 bg-white px-4 text-sm font-bold focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue";

export default function BookingHome({ schools }) {
  const { t } = useAppLanguage();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("car");
  const [area, setArea] = useState("");
  const [sort, setSort] = useState("price");

  const areas = useMemo(() => [...new Set(schools.map((school) => school.area))].sort(), [schools]);
  const rows = useMemo(() => homeRows(schools), [schools]);
  const browsing = query.trim() === "" && area === "";
  const results = useMemo(() => filterSchools(schools, { query, group, area, sort }), [schools, query, group, area, sort]);
  const demo = schools.some((school) => school.demo);

  return (
    <>
      <EnrolledBanner />
      <section className="relative overflow-hidden bg-brand-yellow px-6 pb-36 pt-12 md:px-12 md:pb-44 md:pt-16">
        <PhotoBackdrop src={PHOTOS.driverSeat} priority position="center 60%" />
        <div className="relative mx-auto max-w-6xl">
          <div className="pointer-events-none absolute right-12 top-16 hidden lg:block xl:right-[calc((100vw-72rem)/2+3rem)]">
            <Image
              src="/logo-icon.png"
              alt=""
              width={160}
              height={160}
              className="h-44 w-44 select-none drop-shadow-[0_6px_18px_rgb(0_0_0/0.28)]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">{t("brand.name")}</span>
            <span className="inline-flex items-center rounded-full bg-brand-black px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand-yellow">
              {t("book.badge")}
            </span>
          </div>

          <h1 className="mt-8 max-w-3xl font-display text-[2.75rem] font-extrabold leading-[0.95] tracking-tight md:text-7xl">
            {t("book.headline")}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-neutral-800 md:text-xl">{t("book.subheadline")}</p>
          {demo && (
            <div role="note" className="mt-6 max-w-xl rounded-3xl border border-black/10 bg-brand-paper/90 p-5 backdrop-blur">
              <p className="flex items-center gap-2 font-display font-extrabold">
                <span className="rounded-full bg-brand-black px-3 py-0.5 text-xs font-bold uppercase tracking-widest text-brand-yellow">
                  {t("demo.badge")}
                </span>
                {t("demo.banner.title")}
              </p>
              <p className="mt-2 text-sm leading-6 text-neutral-800">{t("demo.banner.body")}</p>
            </div>
          )}

          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              document.getElementById("schools")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="glass mt-10 flex max-w-3xl flex-col gap-3 rounded-3xl p-3 sm:flex-row sm:items-center sm:rounded-full sm:p-2 sm:pl-5"
          >
            <label htmlFor={searchId} className="sr-only">
              {t("book.search.label")}
            </label>
            <span className="hidden sm:block">
              <AppIcon name="search" size={20} />
            </span>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("book.search.placeholder")}
              className="min-h-11 flex-1 rounded-full bg-transparent px-3 text-base placeholder:text-neutral-500 focus:outline-none sm:px-0"
            />
            <Link
              href="/app/onboarding"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              {t("book.match")}
            </Link>
          </form>

          {/* Compare lives on every school card; this makes it visible before the first scroll. */}
          <div className="mt-4 flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() =>
                document.getElementById(browsing ? "school-rows" : "schools")?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/15 bg-white/70 px-5 font-display text-sm font-bold uppercase tracking-wide backdrop-blur transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              <AppIcon name="compare" size={18} />
              {t("book.compare")}
            </button>
            <p className="text-sm font-bold text-neutral-800">{t("book.compareHint")}</p>
          </div>
        </div>

        <RoadTraffic />
      </section>

      {browsing && (
        <section id="school-rows" className="scroll-mt-20 bg-brand-paper px-6 pt-16 md:px-12 md:pt-24">
          <div className="mx-auto max-w-6xl">
            {rows.map((row) => (
              <SchoolRow
                key={row.key}
                title={t(row.titleKey, { area: row.area })}
                schools={row.schools}
                group={row.key === "best-value" ? "car" : group}
              />
            ))}
          </div>
        </section>
      )}

      <section id="schools" className="scroll-mt-20 bg-brand-paper px-6 py-16 md:px-12 md:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight md:text-3xl">{t("rows.all")}</h2>
          <div role="group" aria-label={t("filters.label")} className="flex flex-wrap items-center gap-3">
            <div role="radiogroup" aria-label={t("filters.licence")} className="inline-flex rounded-full border border-black/10 bg-white p-1">
              {["car", "motorcycle"].map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={group === option}
                  onClick={() => setGroup(option)}
                  className={`min-h-9 rounded-full px-5 text-sm font-bold transition-colors ${
                    group === option ? "bg-brand-black text-brand-yellow" : "hover:bg-brand-yellow"
                  }`}
                >
                  {t(option === "car" ? "filters.car" : "filters.motorcycle")}
                </button>
              ))}
            </div>

            <select aria-label={t("filters.area")} value={area} onChange={(event) => setArea(event.target.value)} className={selectClassName}>
              <option value="">{t("filters.allAreas")}</option>
              {areas.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <select aria-label={t("filters.sort")} value={sort} onChange={(event) => setSort(event.target.value)} className={selectClassName}>
              <option value="price">{t("filters.sort.price")}</option>
              <option value="rating">{t(demo ? "demo.compareRating" : "filters.sort.rating")}</option>
            </select>

            <p aria-live="polite" className="ml-auto font-display text-lg font-extrabold">
              {results.length === 1 ? t("results.countOne") : t("results.count", { count: results.length })}
            </p>
          </div>

          {results.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-black/25 p-8">
              <p className="text-lg">{t("results.none")}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setArea("");
                }}
                className="mt-4 rounded-full border border-black/10 px-5 py-2 text-sm font-bold hover:bg-brand-black hover:text-brand-yellow"
              >
                {t("results.clear")}
              </button>
            </div>
          ) : (
            <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((school) => (
                <li key={school.id} className="flex">
                  <SchoolCard school={school} group={group} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <StagesBand />
      <CompareBar />
    </>
  );
}
