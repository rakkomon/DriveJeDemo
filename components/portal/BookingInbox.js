"use client";
import { useEffect, useRef, useState } from "react";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { DECLINE_REASONS } from "@/lib/app/pilotBooking";
import { formatRinggit } from "@/lib/app/pricing";
import { slotText } from "@/lib/app/availability";
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, LinkButton, Notice, PageHeader, PillTabs, Person, Select, StatusChip, Field } from "./ui";

const TONES = { requested: "yellow", accepted: "dark", declined: "plain" };

export default function BookingInbox() {
  const auth = useStaff(), { t, language } = useStaffCopy();
  const [filter, setFilter] = useState("requested"), [rows, setRows] = useState([]), [availability, setAvailability] = useState([]);
  const [cursor, setCursor] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [reasons, setReasons] = useState({}), [pending, setPending] = useState(null), [focus, setFocus] = useState(null);
  const sequence = useRef(0), decisions = useRef({});
  const allowed = auth.status === "signedIn" && auth.member?.role === "schoolAdmin";
  async function load(after = null) {
    const current = ++sequence.current;
    setBusy(true); setError("");
    try {
      const data = await auth.callApi(`/api/portal/bookings?status=${filter}${after ? `&cursor=${after}` : ""}`, { method: "GET" });
      if (current !== sequence.current) return;
      setRows(previous => after ? [...previous, ...data.bookings] : data.bookings); setCursor(data.nextCursor); if (Array.isArray(data.availability)) setAvailability(data.availability);
    } catch (failure) { if (current === sequence.current) { setRows([]); setCursor(null); setError(failure.message); } }
    finally { if (current === sequence.current) setBusy(false); }
  }
  // ?status=requested|accepted|declined&request=<bookingId> (from Review registration) opens that tab and marks the request.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search), status = params.get("status");
    if (["requested", "accepted", "declined"].includes(status)) setFilter(status);
    setFocus(params.get("request"));
  }, []);
  useEffect(() => { if (focus && rows.some(r => r.id === focus)) document.getElementById("request-" + focus)?.scrollIntoView?.({ block: "center" }); }, [focus, rows]);
  useEffect(() => {
    setRows([]); setCursor(null);
    if (allowed) load();
    return () => { sequence.current++; };
  }, [allowed, filter, auth.member?.schoolId]);
  async function decide() {
    const { row, action } = pending; setPending(null);
    if (busy) return;
    const body = { bookingId: row.id, revision: row.revision, action, ...(action === "decline" ? { reasonCode: reasons[row.id] } : {}) };
    const signature = JSON.stringify(body);
    decisions.current[signature] ||= crypto.randomUUID();
    setBusy(true); setError("");
    try {
      await auth.callApi("/api/portal/bookings", { body, idempotencyKey: decisions.current[signature] });
      await load();
    } catch (failure) { setError(failure.message); setBusy(false); }
  }
  if (!allowed) return <p role="alert">{t("schoolAdminRequired")}</p>;
  const tabs = [["requested", "bookingPending"], ["accepted", "bookingAcceptedFilter"], ["declined", "bookingDeclinedFilter"]].map(([key, label]) => ({ key, label: t(label) }));
  return <section>
    <PageHeader eyebrow={t("inboxEyebrow")} title={t("inboxTitle")} description={t("inboxIntro")} actions={<Button variant="secondary" disabled={busy} onClick={() => load()}>{t("bookingRefresh")}</Button>} />
    <PillTabs label={t("inboxFilter")} tabs={tabs} value={filter} onChange={setFilter} />
    {error && <div className="mb-4"><ErrorState title={t(["bookingChanged", "reasonRequired", "notSchoolStaff", "membershipChanged", "schoolAdminRequired", "idempotencyConflict"].includes(error) ? error : "error")} retryLabel={t("retry")} onRetry={() => load()} /></div>}
    {busy && <p role="status" className="mb-4 text-xs">{t("loading")}</p>}
    {!busy && !rows.length && !error && <Card><EmptyState title={t("bookingEmpty")} /></Card>}
    <div className="grid gap-4">{rows.map(row => <Card key={row.id} as="article" id={"request-" + row.id} aria-current={focus === row.id ? "true" : undefined} className={focus === row.id ? "ring-2 ring-brand-blue" : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Person name={row.contact.fullName} sub={`${t("inboxPhone")}: ${row.contact.phone}`} />
        <StatusChip tone={TONES[row.status] || "neutral"}>{t("inboxStatus_" + row.status)}</StatusChip>
      </div>
      <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
        <div><dt className="text-brand-muted">{t("inboxPackage")}</dt><dd className="font-bold">{row.snapshot.name} · {row.snapshot.licenceClass}</dd></div>
        <div><dt className="text-brand-muted">{t("inboxTotal")}</dt><dd className="font-bold tabular-nums">{formatRinggit(row.snapshot.totalSen)}</dd></div>
        <div><dt className="text-brand-muted">{t("bookingRequestedAt")}</dt><dd className="font-bold">{new Date(row.createdAt).toLocaleString(language === "bm" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuala_Lumpur" })}</dd></div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" data-testid="inbox-availability"><span className="text-brand-muted">{t("inboxAvailability")}:</span>{row.preferredTimes?.length ? row.preferredTimes.map(s => { const chip = slotText(s, availability, language); return <StatusChip key={s} tone={chip.offered ? "neutral" : "orange"}>{chip.label}</StatusChip>; }) : <span className="text-brand-muted">{t("inboxNoAvailability")}</span>}</div>
      {row.declineReasonCode && <p className="mt-3 text-xs">{t(row.declineReasonCode)}</p>}
      {row.classOffer?.status === "pending" && <div className="mt-3"><Notice>{t("inboxOfferPending")}</Notice></div>}
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <LinkButton href={`/portal/learners/${row.enrolmentId}`} size="sm">{t("reviewRegistration")}</LinkButton>
        {row.status === "accepted" && <LinkButton href={`/portal/pipeline/kpp01_theory?learner=${row.enrolmentId}`} size="sm">{t("moveToIntake")}</LinkButton>}
        {row.status === "requested" && <>
          <Button disabled={busy || row.classOffer?.status === "pending"} onClick={() => setPending({ row, action: "accept" })}>{t("bookingAccept")}</Button>
          <Field label={t("bookingReason")} className="min-w-52"><Select value={reasons[row.id] || ""} onChange={event => setReasons({ ...reasons, [row.id]: event.target.value })}><option value="">{t("bookingSelectReason")}</option>{DECLINE_REASONS.map(reason => <option key={reason} value={reason}>{t(reason)}</option>)}</Select></Field>
          <Button variant="danger" disabled={busy || !reasons[row.id] || row.classOffer?.status === "pending"} onClick={() => setPending({ row, action: "decline" })}>{t("bookingDecline")}</Button>
        </>}
      </div>
    </Card>)}</div>
    {cursor && <div className="mt-5"><Button variant="secondary" disabled={busy} onClick={() => load(cursor)}>{t("bookingMore")}</Button></div>}
    <ConfirmDialog open={!!pending} danger={pending?.action === "decline"} title={pending?.action === "decline" ? t("inboxConfirmDecline") : t("inboxConfirmAccept")} body={pending?.action === "decline" ? t("inboxDeclineBody") : t("inboxAcceptBody")} confirmLabel={pending?.action === "decline" ? t("bookingDecline") : t("bookingAccept")} cancelLabel={t("cancel")} closeLabel={t("close")} onConfirm={decide} onCancel={() => setPending(null)} />
  </section>;
}
