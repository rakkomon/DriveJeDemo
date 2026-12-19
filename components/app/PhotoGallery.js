"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import AppIcon from "./AppIcon";
import SchoolPhoto from "./SchoolPhoto";

// Fresha-style gallery: one large photo with two beside it, and "See all photos" opening every photo in a dialog.
export default function PhotoGallery({ school }) {
  const { t } = useAppLanguage();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef(null);
  const photos = school.photos ?? [];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal?.();
    if (!open && dialog.open) dialog.close?.();
  }, [open]);

  const frame = "relative overflow-hidden rounded-3xl border border-black/10 bg-brand-paper";

  return (
    <div>
      <div className={`grid gap-4 ${photos.length > 1 ? "md:grid-cols-[2fr_1fr]" : ""}`}>
        <div className={`${frame} aspect-[16/10] md:aspect-auto md:min-h-[22rem]`}>
          <SchoolPhoto school={school} photo={photos[0]} sizes="(min-width: 768px) 60vw, 100vw" priority />
        </div>
        {photos.length > 1 && (
          <div className="hidden gap-4 md:grid md:grid-rows-2">
            {[photos[1], photos[2]].map((photo, index) => (
              <div key={index} className={frame}>
                {photo ? <SchoolPhoto school={school} photo={photo} sizes="30vw" /> : <SchoolPhoto school={{ ...school, photos: [] }} />}
                {index === 1 && (
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-sm font-bold hover:bg-brand-yellow"
                  >
                    <AppIcon name="image" size={16} /> {t("school.seeAllPhotos")}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {photos.length > 1 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-sm font-bold md:hidden"
        >
          <AppIcon name="image" size={16} /> {t("school.seeAllPhotos")}
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label={t("school.photosTitle", { school: school.name })}
        className="m-auto max-h-[90vh] w-[min(64rem,92vw)] overflow-y-auto rounded-3xl border border-black/10 bg-brand-paper p-6 backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-extrabold">{t("school.photosTitle", { school: school.name })}</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("school.close")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white hover:bg-brand-yellow"
          >
            <AppIcon name="close" size={18} />
          </button>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {photos.map((photo) => (
            <li key={photo.src}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-black/10">
                <Image src={photo.src} alt="" fill sizes="(min-width: 640px) 45vw, 90vw" className="object-cover" />
              </div>
              <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-neutral-600 underline">
                {t("school.photoSource")}
              </a>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  );
}
