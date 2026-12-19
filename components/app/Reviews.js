"use client";

import { useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useOptionalAuth } from "@/lib/app/AuthContext";
import { isBooked } from "@/lib/app/enrolment";
import { useMyEnrolment } from "@/lib/app/enrolmentClient";
import { reviewerName, submitReview as defaultSubmit } from "@/lib/app/reviews";
import { directionsUrl } from "@/lib/app/schoolInfo";
import AppIcon from "./AppIcon";
import { inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";
import { formatCount } from "./SchoolCard";

function Stars({ value, size = 16, label }) {
  return (
    <span role="img" aria-label={label} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <AppIcon key={n} name={n <= Math.round(value) ? "star" : "starOutline"} size={size} />
      ))}
    </span>
  );
}

function timeAgo(seconds, language) {
  if (!seconds) return "";
  const days = Math.round((Date.now() / 1000 - seconds) / 86400);
  const format = new Intl.RelativeTimeFormat(language === "bm" ? "ms" : "en", { numeric: "auto" });
  if (days < 7) return format.format(-days, "day");
  if (days < 60) return format.format(-Math.round(days / 7), "week");
  return format.format(-Math.round(days / 30), "month");
}

function ReviewForm({ enrolment, auth, onPosted, submit, t }) {
  const id = useId();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (rating < 1) return setError("reviews.errorRating");
    if (text.trim().length < 10) return setError("reviews.errorText");
    setError(null);
    setStatus("posting");
    try {
      const review = await submit({
        enrolment,
        uid: auth.user.uid,
        rating,
        text: text.trim(),
        authorName: reviewerName(auth.profile?.fullName || enrolment.learner?.fullName),
      });
      onPosted(review);
    } catch {
      setStatus("idle");
      setError("reviews.error");
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-3xl border border-black/10 bg-white p-6 shadow-soft">
      <h3 className="font-display text-xl font-extrabold">{t("reviews.write")}</h3>
      <p className="mt-1 text-sm text-neutral-700">{t("reviews.eligible")}</p>
      <fieldset className="mt-4">
        <legend className={labelClassName}>{t("reviews.rating")}</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={rating === n}
              aria-label={t(n === 1 ? "reviews.star" : "reviews.stars", { n })}
              onClick={() => setRating(n)}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-brand-yellow"
            >
              <AppIcon name={n <= rating ? "star" : "starOutline"} size={26} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4">
        <label htmlFor={`${id}-text`} className={labelClassName}>{t("reviews.text")}</label>
        <textarea
          id={`${id}-text`}
          rows={4}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby={`${id}-hint`}
          className={inputClassName}
        />
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-neutral-600">{t("reviews.textHint")}</p>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{t(error)}</p>}
      <button type="submit" disabled={status === "posting"} className={`${primaryButtonClassName} mt-5 sm:w-auto sm:px-8`}>
        {status === "posting" ? t("reviews.posting") : t("reviews.submit")}
      </button>
    </form>
  );
}

export default function Reviews({ school, initialReviews = [], submit = defaultSubmit, enrolmentState }) {
  const { language, t } = useAppLanguage();
  const auth = useOptionalAuth();
  const live = useMyEnrolment(undefined, !enrolmentState);
  const { enrolment } = enrolmentState ?? live;
  const [reviews, setReviews] = useState(initialReviews);
  const [justPosted, setJustPosted] = useState(false);

  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null;
  const canReview =
    auth?.status === "signedIn" &&
    enrolment?.schoolId === school.id &&
    isBooked(enrolment) &&
    !reviews.some((review) => review.id === enrolment.id);

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">{t("reviews.title")}</h2>
        <span className="rounded-full border border-black/10 px-2.5 text-sm font-bold">{reviews.length}</span>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex items-center gap-3">
          <span className="font-display text-6xl font-extrabold leading-none">{average ? average.toFixed(1) : "–"}</span>
          <AppIcon name={average ? "star" : "starOutline"} size={36} />
        </div>
        <div>
          {average ? (
            <p className="font-bold">{t("reviews.average", { count: reviews.length })}</p>
          ) : (
            <>
              <h3 className="font-display text-xl font-extrabold">{t("reviews.none.title")}</h3>
              <p className="mt-1 max-w-xl text-sm leading-6 text-neutral-700">{t("reviews.none.body")}</p>
            </>
          )}
          {school.google && Number.isFinite(school.google.rating) && <p className="mt-3 inline-flex flex-wrap items-center gap-2 text-sm">
            <AppIcon name="star" size={14} />
            {school.demo ? (
              t("demo.ratingLine", { rating: school.google.rating.toFixed(1), count: formatCount(school.google.count, language) })
            ) : (
              <>
                {t("reviews.google", { rating: school.google.rating.toFixed(1), count: formatCount(school.google.count, language) })}
                <a href={directionsUrl(school)} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
                  {t("reviews.googleLink")}
                </a>
              </>
            )}
          </p>}
        </div>
      </div>

      {justPosted && <p role="status" className="mt-6 font-bold">{t("reviews.thanks")}</p>}
      {canReview && (
        <div className="mt-8">
          <ReviewForm
            enrolment={enrolment}
            auth={auth}
            submit={submit}
            t={t}
            onPosted={(review) => {
              setReviews((previous) => [review, ...previous]);
              setJustPosted(true);
            }}
          />
        </div>
      )}

      {reviews.length > 0 && (
        <ul className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {reviews.map((review) => (
            <li key={review.id}>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-brand-yellow font-display font-extrabold">
                  {review.authorName.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                </span>
                <div>
                  <p className="font-bold">{review.authorName}</p>
                  <Stars value={review.rating} size={14} label={t(review.rating === 1 ? "reviews.star" : "reviews.stars", { n: review.rating })} />
                </div>
              </div>
              <p className="mt-3 leading-7">{review.text}</p>
              <p className="mt-2 text-xs text-neutral-600">
                {timeAgo(review.createdAt?.seconds, language)}
                {review.packageName && ` · ${t(`licence.${review.licenceClass}`)}, ${review.packageName}`}
                {" · "}
                <span className="font-bold">{t("reviews.verified")}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
