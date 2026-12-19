"use client";
import LaneDash from "./LaneDash";
import {monthLabel} from "@/lib/app/monthlySlots";
import SchoolRoad from "./SchoolRoad";
import PortalIcon from "./PortalIcon";
import { useEffect, useState } from "react";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { formatRinggit } from "@/lib/app/pricing";
import { formatDate, formatDateTime } from "@/lib/portal/format";
import { Button, Card, EmptyState, ErrorState, LinkButton, Notice, PageHeader, StatCard } from "./ui";

function BarRow({ label, count, max, note }) {
  const pct = max ? Math.min(100, Math.max(0, count / max * 100)) : 0;
  return <div className="my-3 grid grid-cols-[minmax(90px,40%)_1fr_32px] items-center gap-2 text-xs"><span>{label}</span><div className="h-[20px] overflow-hidden rounded-[5px] bg-brand-paper">{note ? <span className="flex h-full items-center px-2 text-brand-muted">{note}</span> : <div className="h-full rounded-[5px] bg-brand-yellow" style={{ width: `${pct}%` }} />}</div><strong className="text-right tabular-nums">{note ? "—" : count}</strong></div>;
}
// "Today at <school>": lines with a zero count are hidden; when every line is zero the card says so.
function todayDetail(line, t, language) {
  if (line.key === "stagePayable") return t("todayToCollect", { amount: formatRinggit(line.totalSen) });
  if (line.key === "weekendClasses") return t("todaySeats", { used: line.seatsUsed, capacity: line.capacity, dates: formatDate(line.saturday, language) + " – " + formatDate(line.sunday, language) });
  return null;
}
export function TodayCard({ schoolName }) {
  const auth = useStaff(), { t, language } = useStaffCopy();
  const [today, setToday] = useState(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true; setToday(null); setFailed(false);
    auth.callApi("/api/portal/today", { method: "GET" }).then(d => { if (live) setToday(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [auth.member?.schoolId, attempt]);
  const lines = Array.isArray(today?.lines) ? today.lines.filter(l => l.key !== "bookingsWaiting" && l.count > 0) : [];
  return <Card title={t("todayTitle", { school: schoolName })}>
    {failed && <ErrorState title={t("todayLoadError")} body={t("ovLoadErrorBody")} retryLabel={t("retry")} onRetry={() => setAttempt(n => n + 1)} />}
    {!today && !failed && <p role="status" className="text-xs">{t("loading")}</p>}
    {today && !lines.length && <p className="text-sm font-bold">{t("todayAllClear")}</p>}
    {lines.length > 0 && <ul className="grid gap-0" aria-label={t("todayTitle", { school: schoolName })}>{lines.map(line => { const detail = todayDetail(line, t, language); return <li key={line.key} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-black/10 py-3 last:border-0">
      <strong className="grid size-10 place-items-center rounded-xl bg-brand-cream font-display text-lg tabular-nums">{line.count}</strong><span className="min-w-0 text-[13px]"><span className="font-bold">{t("today_" + line.key)}</span>{detail && <small className="mt-1 block text-xs text-brand-muted">{detail}</small>}</span>
      <LinkButton href={line.href} size="sm">{t("todayOpen")}<PortalIcon name="arrow" size={15}/></LinkButton></li>; })}</ul>}
    {today?.bounded && <p className="mt-2 text-[11px] text-brand-muted">{t("ovBounded")}</p>}
  </Card>;
}
export default function StaffHome() {
  const auth = useStaff(), { t, language } = useStaffCopy();
  const [data, setData] = useState(null), [error, setError] = useState(false), [attempt, setAttempt] = useState(0);
  const admin = auth.member?.role === "schoolAdmin";
  useEffect(() => {
    let live = true; setData(null); setError(false);
    if (admin) auth.callApi("/api/portal/overview", { method: "GET" }).then(d => { if (live) setData(d); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [admin, auth.member?.schoolId, attempt]);
  if (!auth.member) return null;
  // Instructors get no figures at all: no money, no identity data.
  if (!admin) return <section><PageHeader eyebrow={auth.member.schoolName} title={t("today")} description={t("accountInstructor")} /><Card><EmptyState title={t("welcome")} body={t("ovTodayInstructor")} /></Card></section>;
  const month = data?.months?.[0];
  const stageMax = Math.max(0, ...(data?.byStage || []).map(s => s.count)), classMax = Math.max(0, ...(data?.byClass || []).map(c => c.count));
  return <section className="grid grid-cols-1 gap-5 [&>*]:min-w-0">
    <header className="relative overflow-hidden rounded-[20px] bg-brand-yellow p-5 sm:px-8 sm:py-6">
      <SchoolRoad />
      <div className="relative flex items-center gap-2 text-sm font-semibold">
        <LaneDash />{process.env.NEXT_PUBLIC_FIREBASE_TARGET === "emulator" ? t("ovDemo") : t("ovEyebrow")}
      </div>
      <h1 className="relative mt-1.5 mb-5 text-3xl font-semibold tracking-tight sm:text-[clamp(30px,4cqw,46px)] sm:leading-tight">{t("ovTitle")}</h1>
      <LinkButton className="relative mr-2" variant="primary" href="/portal/monthly-slots">{t("slotManage")}</LinkButton>
      <Button variant="secondary" className="relative" size="sm" onClick={() => setAttempt(n => n + 1)}>
        <PortalIcon name="refresh" size={16}/>{t("refreshAction")}
      </Button>
    </header>
    {error && <ErrorState title={t("ovLoadError")} body={t("ovLoadErrorBody")} retryLabel={t("retry")} onRetry={() => setAttempt(n => n + 1)} />}
    {!data && !error && <p role="status" className="text-xs">{t("loading")}</p>}
    {data && <>
      {data.bounded && <Notice>{t("ovBounded")}</Notice>}
      <div className="overview-stats rounded-[18px] border border-black/10 bg-white">
        <StatCard label={t("slotBooked")} value={month?.booked ?? "—"} sub={month && monthLabel(month.month, language)} />
        <StatCard label={t("slotAvailable")} value={month?.slots == null ? "—" : month.remaining} sub={month?.slots == null ? t("slotClosed") : t("slotUsed",{n:month.taken,total:month.slots})} />
        <StatCard label={t("ovLearners")} value={data.learners} sub={t("slotActive")} />
        <StatCard label={t("ovCollected")} value={formatRinggit(data.money.collectedSen)} sub={t("ovCollectedSub")} />
        <StatCard label={t("ovOutstanding")} value={formatRinggit(data.money.outstandingSen)} sub={t("ovOutstandingSub", { n: data.money.learnersWithBalance })} />
      </div>
    </>}
    <div className="daily-grid">
      <TodayCard key={attempt} schoolName={auth.member.schoolName} />
      {data && (
        <Card title={t("ovUpcoming")}>
          {data.upcoming.length === 0 ? <p className="text-xs text-brand-muted">{t("ovUpcomingEmpty")}</p> : data.upcoming.map(c => <div key={c.id} className="border-b border-black/10 py-3.5 last:border-0"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">KPP01 · {formatDateTime(new Date(c.start), language)}</p><small className="text-xs text-brand-muted">{t("ovSeats", { reserved: c.reserved, capacity: c.capacity })}</small></div></div><div className="mt-2 h-2.5 overflow-hidden rounded-lg bg-[#efeee7]"><span className="block h-full rounded-lg bg-brand-yellow" style={{ width: `${c.capacity ? Math.min(100, c.reserved / c.capacity * 100) : 0}%` }} /></div></div>)}
          <div className="mt-4"><LinkButton href="/portal/pipeline/kpp01_theory" size="sm">{t("ovOpenPipeline")}</LinkButton></div>
        </Card>
      )}
    </div>
    {data && <>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title={t("navSlots")} aside={<LinkButton href="/portal/monthly-slots" size="sm">{t("slotEdit")}</LinkButton>}>
          {data.months?.map(m => <BarRow key={m.month} label={monthLabel(m.month, language)} count={m.taken} max={m.slots} note={m.slots === null ? t("slotClosed") : null} />)}
          <p className="mt-4 text-xs text-brand-muted">{t("slotHoldNote")}</p>
        </Card>
        <Card title={t("ovByStage")} aside={<strong>{data.learners}</strong>}>{data.byStage.map(s => <BarRow key={s.key} label={t("stage_" + s.key)} count={s.count} max={stageMax} />)}</Card>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title={t("ovByClass")}>{data.byClass.length ? data.byClass.map(c => <BarRow key={c.licenceClass} label={c.licenceClass} count={c.count} max={classMax} />) : <p className="text-xs text-brand-muted">{t("ovNoRequests")}</p>}</Card>
        <Card title={t("ovCoverage")}>
          {["ovListingViewed", "ovBookingStarted", "ovLessons", "ovTrend"].map(k =>
            <div key={k} className="flex justify-between gap-3 border-b border-black/10 py-3 text-sm">
              <span>{t(k)}</span><span className="text-brand-muted">{t("ovNotTracked")}</span>
            </div>)}
        </Card>
      </div>
    </>}
  </section>;
}
