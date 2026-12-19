"use client";

import Link from "next/link";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useOptionalAuth } from "@/lib/app/AuthContext";
import AppIcon from "./AppIcon";

// The heart. Signed-in learners save schools to their account; guests are pointed to sign-in. Demo schools have no
// accounts to save to, so no heart.
export default function SaveButton({ school, variant = "overlay" }) {
  const { t } = useAppLanguage();
  const auth = useOptionalAuth();
  if (school.demo) return null;
  const signedIn = auth?.status === "signedIn";
  const saved = signedIn && auth.isFavourite(school.id);

  const overlay =
    "flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white transition hover:scale-105";
  const labelled =
    "inline-flex min-h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-4 text-sm font-bold hover:bg-brand-yellow";

  if (!signedIn) {
    return (
      <Link
        href={`/app/sign-in?next=${encodeURIComponent(`/app/schools/${school.id}`)}`}
        aria-label={t("card.signInToSave")}
        className={variant === "overlay" ? overlay : labelled}
      >
        <AppIcon name="heart" size={18} />
        {variant !== "overlay" && t("school.save")}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={t(saved ? "card.unsave" : "card.save", { name: school.name })}
      onClick={(event) => {
        event.preventDefault();
        auth.toggleFavourite(school.id);
      }}
      className={variant === "overlay" ? overlay : labelled}
    >
      <AppIcon name={saved ? "heartFilled" : "heart"} size={18} className={saved ? "text-red-600" : ""} />
      {variant !== "overlay" && t(saved ? "school.saved" : "school.save")}
    </button>
  );
}
