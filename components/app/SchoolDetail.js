"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { formatRinggit, quote } from "@/lib/app/pricing";
import AppIcon from "./AppIcon";
import { Panel } from "./BookingForm";
import PhotoGallery from "./PhotoGallery";
import QuoteRequest from "./QuoteRequest";
import Reviews from "./Reviews";
import SaveButton from "./SaveButton";
import SchoolCard, { formatCount } from "./SchoolCard";
import { directionsUrl, formatTime, mapEmbedUrl, openStatus } from "@/lib/app/schoolInfo";

const CLASS_ORDER = ["D", "DA", "B2", "BFULL"];

function perkLabel(t, perk) {
  return t(`perk.${perk.key}`, { value: perk.value });
}

// Only what the school states: package inclusions, school-wide perks and price notes. Nothing is assumed.
function IncludedList({ items, t }) {
  if (items.length === 0) return <p className="text-sm text-neutral-600">{t("school.includedNone")}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm font-bold">
          <AppIcon name="check" size={18} className="mt-0.5 shrink-0 text-green-700" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function PackageCard({ pkg, school, addClass, selected, onSelect, t }) {
  const price = quote(pkg, { addClass }).total;
  const included = [...pkg.inclusions.map((perk) => perkLabel(t, perk)), ...school.perks.map((perk) => perkLabel(t, perk))];

  return (
    <article
      className={`rounded-3xl border border-black/10 p-6 transition ${
        selected ? "bg-white shadow-soft" : "bg-brand-paper"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-display text-2xl font-extrabold leading-tight">{pkg.name}</h3>
        <p className="text-right">
          <span className="block font-display text-3xl font-extrabold tracking-tight">{formatRinggit(price)}</span>
          <span className="text-xs font-bold text-neutral-600">{t("card.allIn")}</span>
        </p>
      </div>
      {addClass && (
        <p className="mt-1 text-xs font-bold text-neutral-700">
          {pkg.addClassPrice != null ? t("school.addClass.applied") : t("school.addClass.none")}
        </p>
      )}

      <div className="mt-5">
        <IncludedList items={included} t={t} />
      </div>

      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={`mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full font-display text-sm font-bold uppercase tracking-wide ${
          selected ? "bg-brand-black text-brand-yellow" : "border border-black/10 bg-white hover:bg-brand-yellow"
        }`}
      >
        {selected && <AppIcon name="check" size={16} />}
        {t(selected ? "school.selected" : "school.select")}
      </button>
    </article>
  );
}

function PriceNotes({ school, t }) {
  const notes = [];
  if (school.priceNotes.sstIncluded) notes.push(t("note.sstIncluded"));
  if (school.priceNotes.jpjFeesIncluded) notes.push(t("note.jpjFeesIncluded"));
  if (school.priceNotes.transportExtra) notes.push(t("note.transportExtra", { amount: formatRinggit(school.priceNotes.transportExtra) }));
  if (notes.length === 0) return null;
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {notes.map((note) => (
        <li key={note} className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-bold">{note}</li>
      ))}
    </ul>
  );
}

function QuoteOnly({ school, t }) {
  const perks = school.perks.map((perk) => perkLabel(t, perk));
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{t("school.quoteOnly.title")}</h2>
        <p className="mt-3 max-w-xl text-neutral-700">{t("school.quoteOnly.body", { school: school.name })}</p>
      </div>
      {perks.length > 0 && (
        <Panel>
          <h3 className="font-display text-xl font-extrabold">{t("school.quoteOnly.perks")}</h3>
          <div className="mt-4">
            <IncludedList items={perks} t={t} />
          </div>
        </Panel>
      )}
      <Panel>
        <div id="quote" className="scroll-mt-28">
          <QuoteRequest school={school} />
        </div>
      </Panel>
    </div>
  );
}

function OpenStatus({ school, t, language }) {
  // Computed after mount: the server and the visitor's browser would disagree on "now".
  const [status, setStatus] = useState(null);
  useEffect(() => setStatus(openStatus(school.hours)), [school.hours]);
  if (!status) return null;
  if (status.open) return <span className="font-bold text-green-700">{t("school.openUntil", { time: formatTime(status.closesAt, language) })}</span>;
  const time = formatTime(status.opensAt, language);
  const today = new Date().getDay() === status.opensDay;
  return (
    <span className="font-bold text-orange-700">
      {today ? t("school.opensToday", { time }) : t("school.opensDay", { day: t(`day.${status.opensDay}`), time })}
    </span>
  );
}

function HoursTable({ school, t, language }) {
  if (!school.hours) return <p className="text-sm text-neutral-700">{t("school.hoursNone")}</p>;
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div>
      <dl className="space-y-1.5 text-sm">
        {order.map((day) => {
          const range = school.hours.days[day];
          return (
            <div key={day} className="flex justify-between gap-6">
              <dt>{t(`day.${day}`)}</dt>
              <dd className="font-bold">{range ? `${formatTime(range[0], language)} – ${formatTime(range[1], language)}` : "–"}</dd>
            </div>
          );
        })}
      </dl>
      {school.hours.closedOnPublicHolidays && <p className="mt-2 text-xs text-neutral-600">{t("school.hoursHolidays")}</p>}
    </div>
  );
}

const SECTION = "scroll-mt-32 border-t border-black/10 pt-12";

export default function SchoolDetail({ school, nearby = [], reviews = [] }) {
  const { language, t } = useAppLanguage();
  const classes = CLASS_ORDER.filter((licenceClass) => school.packages.some((pkg) => pkg.licenceClass === licenceClass));
  const [licenceClass, setLicenceClass] = useState(classes[0]);
  const [addClass, setAddClass] = useState(false);
  const inClass = school.packages.filter((pkg) => pkg.licenceClass === licenceClass);
  const [selectedId, setSelectedId] = useState(inClass[0]?.id);
  const current = inClass.find((pkg) => pkg.id === selectedId) ?? inClass[0];
  const breakdown = current ? quote(current, { addClass }) : null;
  const anyAddClass = school.packages.some((pkg) => pkg.addClassPrice != null);
  const checkedAt = school.sources[0]?.checkedAt
    ? new Date(`${school.sources[0].checkedAt}T00:00:00`).toLocaleDateString(language === "bm" ? "ms-MY" : "en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;
  const hasTeam = school.instructors?.length > 0;
  const tabs = [
    { id: "photos", key: "school.tab.photos" },
    { id: "packages", key: "school.tab.packages" },
    ...(hasTeam ? [{ id: "team", key: "school.tab.team" }] : []),
    { id: "reviews", key: "school.tab.reviews" },
    { id: "about", key: "school.tab.about" },
  ];

  function chooseClass(next) {
    setLicenceClass(next);
    setSelectedId(school.packages.find((pkg) => pkg.licenceClass === next)?.id);
  }

  const rating = school.google && Number.isFinite(school.google.rating) ? (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-bold">{school.google.rating.toFixed(1)}</span>
      <AppIcon name="star" size={16} />
      <span className="text-neutral-700">
        ({school.demo ? t("demo.ratingCount", { count: formatCount(school.google.count, language) }) : `${formatCount(school.google.count, language)} Google`})
      </span>
    </span>
  ) : null;

  return (
    <div className="bg-brand-paper">
      <section className="px-6 pt-8 md:px-12 md:pt-12">
        <div className="mx-auto max-w-6xl">
          <nav aria-label="Breadcrumb" className="text-sm">
            <ol className="flex flex-wrap items-center gap-1.5 text-neutral-600">
              <li><Link href="/app" className="hover:underline">{t("school.breadcrumb")}</Link></li>
              <li aria-hidden="true">/</li>
              <li>{school.area}</li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-bold text-brand-black">{school.name}</li>
            </ol>
          </nav>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              {school.demo && (
                <span className="mb-3 inline-flex rounded-full bg-brand-black px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-yellow">
                  {t("demo.badge")}
                </span>
              )}
              <h1 className="max-w-4xl font-display text-[2.25rem] font-extrabold leading-[1] tracking-tight md:text-5xl">{school.name}</h1>
            </div>
            <SaveButton school={school} variant="labelled" />
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:text-base">
            {rating}
            {school.hours && <span aria-hidden="true">/</span>}
            <OpenStatus school={school} t={t} language={language} />
            <span aria-hidden="true">/</span>
            <span>{school.area}</span>
            {!school.demo && (
              <a href={directionsUrl(school)} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
                {t("school.directions")}
              </a>
            )}
          </p>

          <div id="photos" className="mt-8 scroll-mt-32">
            <PhotoGallery school={school} />
            {school.photos?.length > 0 && <p className="mt-3 text-xs text-neutral-600">{t(school.demo ? "demo.photoCredit" : "school.photoCredit")}</p>}
          </div>
        </div>
      </section>

      <nav aria-label={t("school.tabs")} className="sticky top-[58px] z-20 mt-10 border-y border-black/10 bg-brand-paper/95 px-6 backdrop-blur md:top-[66px] md:px-12">
        <ul className="mx-auto flex max-w-6xl gap-6 overflow-x-auto text-sm font-bold [scrollbar-width:none]">
          {tabs.map((tab) => (
            <li key={tab.id}>
              <a href={`#${tab.id}`} className="inline-block whitespace-nowrap py-3.5 hover:underline hover:underline-offset-4">
                {t(tab.key)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="px-6 pb-20 pt-12 md:px-12">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_minmax(0,24rem)]">
          <div className="flex min-w-0 flex-col gap-16">
            <div id="packages" className="scroll-mt-32">
              {current ? (
                <>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{t("school.packages")}</h2>
                  <p className="mt-3 max-w-xl text-neutral-700">{t("school.packagesBody")}</p>

                  <div role="radiogroup" aria-label={t("school.chooseClass")} className="mt-8 inline-flex flex-wrap gap-1 rounded-3xl border border-black/10 bg-white p-1 sm:rounded-full">
                    {classes.map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={licenceClass === option}
                        onClick={() => chooseClass(option)}
                        className={`min-h-9 rounded-full px-4 text-sm font-bold ${licenceClass === option ? "bg-brand-black text-brand-yellow" : "hover:bg-brand-yellow"}`}
                      >
                        {t(`licence.${option}`)}
                      </button>
                    ))}
                  </div>

                  {anyAddClass && (
                    <label className="mt-5 flex max-w-xl cursor-pointer items-start gap-3 rounded-2xl border border-black/10 bg-white p-4">
                      <input type="checkbox" checked={addClass} onChange={(event) => setAddClass(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-brand-black" />
                      <span>
                        <span className="block font-bold">{t("school.addClass.label")}</span>
                        <span className="mt-1 block text-sm text-neutral-700">{t("school.addClass.hint")}</span>
                      </span>
                    </label>
                  )}

                  <div className="mt-8 grid gap-5 xl:grid-cols-2">
                    {inClass.map((pkg) => (
                      <PackageCard key={pkg.id} pkg={pkg} school={school} addClass={addClass} selected={pkg.id === current.id} onSelect={() => setSelectedId(pkg.id)} t={t} />
                    ))}
                  </div>

                  <PriceNotes school={school} t={t} />
                  {checkedAt && (
                    <p className="mt-4 text-xs text-neutral-600">
                      {t("school.source", { date: checkedAt })}{" "}
                      <a href={school.sources[0].url} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
                        {t("school.sourceLink")}
                      </a>
                    </p>
                  )}
                </>
              ) : (
                <QuoteOnly school={school} t={t} />
              )}
            </div>

            {hasTeam && (
              <div id="team" className={SECTION}>
                <h2 className="font-display text-3xl font-extrabold tracking-tight">{t("school.team")}</h2>
                <ul className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
                  {school.instructors.map((instructor) => (
                    <li key={instructor.name} className="text-center">
                      <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-black/10 bg-brand-yellow font-display text-2xl font-extrabold">
                        {instructor.name[0]}
                      </span>
                      <p className="mt-2 font-bold">{instructor.name}</p>
                      <p className="text-xs text-neutral-600">{instructor.licenceClasses.join(", ")}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div id="reviews" className={SECTION}>
              <Reviews school={school} initialReviews={reviews} />
            </div>

            <div id="about" className={SECTION}>
              <h2 className="font-display text-3xl font-extrabold tracking-tight">{t("school.about")}</h2>
              <div className="mt-6 grid gap-8 md:grid-cols-2">
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="font-display text-lg font-extrabold">{t("school.address")}</h3>
                    <p className="mt-2 text-sm leading-6">{school.address}</p>
                    {school.demo ? (
                      <p className="mt-1 text-sm text-neutral-600">{t("demo.address")}</p>
                    ) : (
                      <a href={directionsUrl(school)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-bold underline underline-offset-2">
                        {t("school.directions")}
                      </a>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-extrabold">{t("school.hours")}</h3>
                    <div className="mt-2">
                      <HoursTable school={school} t={t} language={language} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm">
                    {school.phone && (
                      <p className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 font-bold">
                        <AppIcon name="phone" size={16} /> {school.phone}
                      </p>
                    )}
                    {school.website && (
                      <a href={school.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 font-bold hover:bg-brand-black hover:text-brand-yellow">
                        <AppIcon name="globe" size={16} /> {t("school.website")}
                      </a>
                    )}
                  </div>
                </div>
                {/* A demo school has no real place to pin. */}
                {!school.demo && (
                  <div className="relative min-h-64 overflow-hidden rounded-3xl border border-black/10 bg-white">
                    <iframe
                      title={t("school.mapTitle", { school: school.name })}
                      src={mapEmbedUrl(school)}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="absolute inset-0 h-full w-full"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <aside className="h-fit rounded-3xl border border-black/10 bg-white p-6 shadow-soft lg:sticky lg:top-36">
            <h2 className="font-display text-2xl font-extrabold leading-tight">{school.name}</h2>
            <p className="mt-2 text-sm">{rating}</p>

            {current ? (
              <>
                <div className="mt-5 border-t border-black/10 pt-4">
                  <p className="text-sm font-bold text-neutral-600">{t(`licence.${current.licenceClass}`)}</p>
                  <p className="font-display text-lg font-extrabold">{current.name}</p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt>{breakdown.addClass ? t("school.addClass.applied") : t("school.schoolPrice")}</dt>
                      <dd className="font-bold">{formatRinggit(breakdown.schoolPrice)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>{t("school.serviceFee")}</dt>
                      <dd className="font-bold">{formatRinggit(breakdown.serviceFee)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-black/10 pt-3 text-base">
                      <dt className="font-bold">{t("school.total")}</dt>
                      <dd className="font-display text-xl font-extrabold">{formatRinggit(breakdown.total)}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 flex items-center gap-1.5 rounded-xl border border-black/10 bg-brand-yellow px-3 py-1.5 text-xs font-bold">
                    <AppIcon name="check" size={14} />
                    {current.schemaVersion===2 ? 'Payment follows the school’s approved stages after acceptance.' : t("school.payOnce")}
                  </p>
                </div>
                <Link
                  href={`/app/schools/${school.id}/enrol?package=${current.id}${addClass ? "&addClass=1" : ""}`}
                  className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-brand-black font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900"
                >
                  {t("school.enrol")}
                </Link>
                <p className="mt-3 text-xs leading-5 text-neutral-700">{t(school.demo ? "demo.notPartner" : "school.notPartner")}</p>
              </>
            ) : (
              <a href="#quote" className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-brand-black font-display text-sm font-bold uppercase tracking-wide text-brand-yellow hover:bg-neutral-900">
                {t("card.requestQuote")}
              </a>
            )}

            <div className="mt-5 space-y-3 border-t border-black/10 pt-4 text-sm">
              {school.hours && (
                <p className="flex items-start gap-2">
                  <AppIcon name="clock" size={18} className="mt-0.5 shrink-0" />
                  <OpenStatus school={school} t={t} language={language} />
                </p>
              )}
              <p className="flex items-start gap-2">
                <AppIcon name="pin" size={18} className="mt-0.5 shrink-0" />
                <span>
                  {school.address}
                  {!school.demo && (
                    <a href={directionsUrl(school)} target="_blank" rel="noopener noreferrer" className="mt-1 block font-bold underline underline-offset-2">
                      {t("school.directions")}
                    </a>
                  )}
                </span>
              </p>
            </div>
          </aside>
        </div>

        {nearby.length > 0 && (
          <div className="mx-auto mt-20 max-w-6xl border-t border-black/10 pt-12">
            <h2 className="font-display text-3xl font-extrabold tracking-tight">{t("school.nearby")}</h2>
            <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {nearby.map((other) => (
                <li key={other.id} className="flex">
                  <SchoolCard school={other} showCompare={false} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
