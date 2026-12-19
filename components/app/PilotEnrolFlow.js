"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dayLabel, sortSlots, windowLabel } from "@/lib/app/availability";
import { useAuth } from "@/lib/app/AuthContext";
import { useStaffCopy } from "@/lib/portal/StaffContext";
import { pilotQuote, selectPackageVariant } from "@/lib/app/pilotBooking";
import { reserveEnrolment } from "@/lib/app/enrolmentClient";
import { formatRinggit } from "@/lib/app/pricing";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import LearnerProfileGate from "./LearnerProfileGate";

export default function PilotEnrolFlow({ school, pkg, reserve = reserveEnrolment }) {
  const auth = useAuth(), { t, language } = useStaffCopy();
  // Availability choices follow the school's opening hours (served by /api/booking-availability). Optional.
  const [options, setOptions] = useState([]), [times, setTimes] = useState([]);
  useEffect(() => {
    let live = true;
    if (typeof fetch === "function") fetch("/api/booking-availability?school=" + encodeURIComponent(school.id), { cache: "no-store" })
      .then(r => r.ok ? r.json() : { options: [] }).then(d => { if (live) setOptions(Array.isArray(d?.options) ? d.options : []); }).catch(() => {});
    return () => { live = false; };
  }, [school.id]);
  const toggleTime = slot => setTimes(list => list.includes(slot) ? list.filter(s => s !== slot) : sortSlots([...list, slot]));
  const { t: learnerCopy } = useAppLanguage();
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [myKad,setMyKad]=useState(''), [b2,setB2]=useState(false), [issued,setIssued]=useState('');
  const facts={hasMyKad:myKad===''?null:myKad==='yes',licencesHeld:b2?['B2']:[],b2IssuedOn:issued||null,pickup:null,language:null};
  const submission = useRef(null);
  let quote;
  try { quote = pilotQuote(selectPackageVariant(pkg,facts)); } catch { /* Unconfirmed package cannot be submitted. */ }
  async function submit(event) {
    event.preventDefault();
    if (state === "sending" || !agreed) return;
    const body = { schemaVersion: 2, schoolId: school.id, packageId: pkg.packageId, packageVersionId: pkg.packageVersionId,
      consentVersion: pkg.consentVersion,
      ...(pkg.variants?.length?{facts}:{}), ...(times.length ? { preferredTimes: times } : {}) };
    const serialized = JSON.stringify(body);
    if (submission.current?.serialized !== serialized) submission.current = { serialized, key: crypto.randomUUID() };
    setState("sending"); setError("");
    try {
      await reserve(auth.user, { ...body, idempotencyKey: submission.current.key });
      setState("sent");
    } catch (failure) {
      setError(["alreadyEnrolled", "packageUnavailable", "packageChanged", "verifiedEmailRequired", "idempotencyConflict",
        "profileIncomplete", "phoneUnverified", "availabilityOutsideHours"].includes(failure.message) ? failure.message : "error");
      setState("idle");
    }
  }
  return <section className="mx-auto max-w-2xl px-6 py-12">
    <h1 className="font-display text-3xl font-extrabold">{pkg.name}</h1>
    <p className="mt-2">{school.name}</p>
    {Boolean(pkg.variants?.length)&&<fieldset className="my-6 space-y-3"><legend>Eligibility — checked by the school before acceptance</legend>
      <label className="block">Do you have MyKad? <select value={myKad} onChange={e=>setMyKad(e.target.value)}><option value="">Choose</option><option value="yes">Yes</option><option value="no">No</option></select></label>
      <label className="block"><input type="checkbox" checked={b2} onChange={e=>setB2(e.target.checked)}/> I hold a B2 licence</label>
      {b2&&<label className="block">B2 issued on <input type="date" value={issued} onChange={e=>setIssued(e.target.value)}/></label>}
    </fieldset>}
    {!quote ? <p role="alert" className="mt-6">{t("packageUnavailable")}</p> : <>
      <dl className="my-6 grid grid-cols-2 gap-3 rounded-2xl bg-white p-6">
        <dt>{t("bookingBase")}</dt><dd>{formatRinggit(quote.baseSen)}</dd>
        <dt>{t("bookingTax")}</dt><dd>{formatRinggit(quote.taxSen)}</dd>
        <dt className="font-bold">{t("bookingTotal")}</dt><dd className="font-bold">{formatRinggit(quote.totalSen)}</dd>
      </dl>
      <ol className="space-y-2">{quote.stages.map((stage, index) => <li key={stage.id} className="rounded-xl border border-black/10 p-4">
        <strong>{t("bookingStage")} {index + 1} — {formatRinggit(stage.amountSen)}</strong>
        <p>{t("bookingTrigger")}: {stage.trigger}</p>
      </li>)}</ol>
      {options.length > 0 && <fieldset className="my-6 space-y-3" data-testid="availability"><legend className="font-bold">{t("bookingAvailability")}</legend>
        <p className="text-sm">{t("bookingAvailabilityNote")}</p>
        {options.map(row => <div key={row.day} className="flex flex-wrap items-center gap-2"><span className="w-12 text-sm font-bold">{dayLabel(row.day, language)}</span>
          {row.windows.map(w => <label key={w.slot} className="flex items-center gap-1.5 rounded-full border border-black/15 px-3 py-1 text-sm"><input type="checkbox" checked={times.includes(w.slot)} onChange={() => toggleTime(w.slot)} />{windowLabel(w.id, language)} <span className="tabular-nums text-black/60">{w.start}–{w.end}</span></label>)}
        </div>)}
      </fieldset>}
      <p className="my-6">{t("bookingIntro")}</p>
      {state === "sent" ? <div role="status"><p>{t("bookingSent")}</p><Link className="underline" href="/app/enrolment">{t("bookingOpen")}</Link></div>
        : auth.status !== "signedIn" ? <Link className="underline" href={`/app/sign-in?next=${encodeURIComponent(`/app/schools/${school.id}/enrol?package=${pkg.id}`)}`}>{t("bookingSignIn")}</Link>
        : <LearnerProfileGate user={auth.user} key={error === "profileIncomplete" ? "reload" : "profile"}>
          <form onSubmit={submit} className="space-y-5">
          <label className="flex gap-3"><input type="checkbox" required checked={agreed} onChange={event => setAgreed(event.target.checked)} />{t("bookingTerms")}</label>
          {error && <p role="alert">{["profileIncomplete", "phoneUnverified"].includes(error) ? learnerCopy(`learner.${error}`) : t(error)}</p>}
          <button disabled={state === "sending"} className="rounded-full bg-black px-6 py-3 font-bold text-brand-yellow disabled:opacity-50">{t(state === "sending" ? "working" : "bookingSubmit")}</button>
          </form>
        </LearnerProfileGate>}
    </>}
  </section>;
}
