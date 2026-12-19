"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { toggleCompare, useCompareIds } from "@/lib/app/compareStore";
import { cheapestPackage, formatRinggit, quote } from "@/lib/app/pricing";
import { LICENCE_CHOICES } from "@/lib/app/matching";
import AppIcon from "./AppIcon";
import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";
import { formatCount } from "./SchoolCard";

export default function CompareSchools({ schools }) {
  const { language, t } = useAppLanguage();
  const ids = useCompareIds();
  const [licence, setLicence] = useState("D");
  const picked = ids.map((id) => schools.find((school) => school.id === id)).filter(Boolean);

  // A school with several packages for a licence is compared on its cheapest one, named in the table.
  const priceFor = (school, licenceClass) => cheapestPackage(school, licenceClass);

  return (
    <>
      <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-14 md:px-12 md:py-20">
        <PhotoBackdrop src={PHOTOS.cityNight} priority position="center 60%" />
        <div className="relative mx-auto max-w-6xl">
          <h1 className="font-display text-[2.5rem] font-extrabold leading-[0.95] tracking-tight md:text-6xl">{t("compare.title")}</h1>
        </div>
      </section>

      <section className="bg-brand-paper px-6 py-14 md:px-12 md:py-20">
        <div className="mx-auto max-w-6xl">
          {picked.length === 0 ? (
            <div className="max-w-xl rounded-3xl border border-black/10 bg-white p-6 shadow-soft md:p-8">
              <p className="text-lg leading-8">{t("compare.empty")}</p>
              <Link
                href="/app#schools"
                className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand-black px-6 font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900"
              >
                {t("cta.findSchool")}
              </Link>
            </div>
          ) : (
            <>
              <div role="radiogroup" aria-label={t("filters.licence")} className="inline-flex flex-wrap gap-1 rounded-3xl border border-black/10 bg-white p-1 sm:rounded-full">
                {LICENCE_CHOICES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={licence === option}
                    onClick={() => setLicence(option)}
                    className={`min-h-9 rounded-full px-4 text-sm font-bold ${licence === option ? "bg-brand-black text-brand-yellow" : "hover:bg-brand-yellow"}`}
                  >
                    {t(`licence.${option}`)}
                  </button>
                ))}
              </div>

              <div className="mt-8 overflow-x-auto rounded-3xl border border-black/10 bg-white shadow-soft">
                <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/10">
                      <th scope="col" className="w-40 p-4" />
                      {picked.map((school) => (
                        <th key={school.id} scope="col" className="p-4 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/app/schools/${school.id}`} className="font-display text-lg font-extrabold leading-tight hover:underline">
                              {school.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleCompare(school.id)}
                              aria-label={t("compare.remove", { name: school.name })}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 hover:bg-brand-black hover:text-brand-yellow"
                            >
                              <span aria-hidden="true" className="text-base leading-none">×</span>
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-neutral-200">
                      <th scope="row" className="p-4 font-bold">{t("compare.row.area")}</th>
                      {picked.map((school) => (
                        <td key={school.id} className="p-4">{school.area}</td>
                      ))}
                    </tr>
                    <tr className="border-b border-neutral-200">
                      <th scope="row" className="p-4 font-bold">{t(picked.some((school) => school.demo) ? "demo.compareRating" : "compare.row.google")}</th>
                      {picked.map((school) => (
                        <td key={school.id} className="p-4">
                          <span className="inline-flex items-center gap-1">
                            <AppIcon name="star" size={14} /> {school.google.rating.toFixed(1)}
                          </span>{" "}
                          <span className="text-neutral-600">({formatCount(school.google.count, language)})</span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-neutral-200 bg-brand-yellow-lighter/40">
                      <th scope="row" className="p-4 font-bold">{t("school.total")}</th>
                      {picked.map((school) => {
                        const pkg = priceFor(school, licence);
                        return (
                          <td key={school.id} className="p-4 font-display text-xl font-extrabold">
                            {pkg ? formatRinggit(quote(pkg).total) : <span className="text-sm font-bold text-neutral-500">{t(school.packages.length ? "compare.row.notOffered" : "card.quoteOnly")}</span>}
                            {pkg && <span className="mt-1 block text-xs font-bold text-neutral-600">{pkg.name}</span>}
                          </td>
                        );
                      })}
                    </tr>
                    <tr className="border-b border-neutral-200">
                      <th scope="row" className="p-4 font-bold">{t("school.schoolPrice")}</th>
                      {picked.map((school) => {
                        const pkg = priceFor(school, licence);
                        return <td key={school.id} className="p-4">{pkg ? formatRinggit(pkg.schoolPrice) : "–"}</td>;
                      })}
                    </tr>
                    <tr>
                      <th scope="row" className="p-4 font-bold">{t("school.serviceFee")}</th>
                      {picked.map((school) => {
                        const pkg = priceFor(school, licence);
                        return <td key={school.id} className="p-4">{pkg ? formatRinggit(quote(pkg).serviceFee) : "–"}</td>;
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
