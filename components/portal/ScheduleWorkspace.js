"use client";
import { useEffect, useState } from "react";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { formatDate, formatDay } from "@/lib/portal/format";
import Link from "next/link";
import { slotText } from "@/lib/app/availability";
import { Button, Card, DataTable, Drawer, EmptyState, ErrorState, LinkButton, Notice, PageHeader, ReadOnlyField, StatusChip } from "./ui";

export const LICENCE_LABEL = { D: "D", DA: "DA", B2: "B2", BFULL: "B Full" };

const ROW = 44; // px per hour in the week grid
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const shortDate = (date, language) => new Date(`${date}T12:00:00+08:00`).toLocaleDateString(language === "bm" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short" });
export const batchName = (c, language) => c.name || `${c.type} · ${shortDate(c.date, language)}`;

function DayState({ day, t }) {
  if (day.holiday) return <StatusChip tone="plain">{t("scHoliday")}</StatusChip>;
  if (day.closed) return <StatusChip tone="plain">{t("scClosed")}</StatusChip>;
  return <span className="text-[10px] text-brand-muted tabular-nums">{day.open[0]}–{day.open[1]}</span>;
}
function ClassBlock({ c, t, language, onSelect, style, className = "" }) {
  return <button type="button" onClick={() => onSelect?.(c)} style={style} data-class-id={c.id}
    className={`overflow-hidden rounded-[10px] border border-[#d7bd55] bg-brand-yellow p-2 text-left text-[11px] leading-tight hover:border-black focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-blue ${c.status === "closed" ? "opacity-60" : ""} ${className}`}>
    <strong className="block">{batchName(c, language)}</strong>
    <span className="block tabular-nums">{c.startTime}–{c.endTime}</span>
    <span className="block tabular-nums">{t("scSeats", { used: c.reserved, capacity: c.capacity })}</span>
  </button>;
}

// Weekly calendar. Wide screens: Mon–Sun columns with hour rows; narrow screens: a day-by-day list.
export function WeekGrid({ data, t, language, onSelect, dayFooter }) {
  const { startHour, endHour } = data.grid, hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i), height = hours.length * ROW;
  return <div className="hidden overflow-x-auto md:block" data-testid="schedule-grid">
    <div className="grid min-w-[760px] grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-x-1.5">
      <div />
      {data.days.map(day => <div key={day.date} className={`rounded-t-[10px] px-2 py-2 text-xs ${day.date === data.today ? "bg-brand-cream" : ""}`}>
        <strong className="block">{formatDay(day.date, language)}</strong><DayState day={day} t={t} />
      </div>)}
      <div className="relative" style={{ height }}>{hours.map((h, i) => <span key={h} className="absolute right-1 text-[10px] tabular-nums text-brand-muted" style={{ top: i * ROW - 6 }}>{String(h).padStart(2, "0")}:00</span>)}</div>
      {data.days.map(day => {
        const off = day.closed || day.holiday;
        return <div key={day.date} data-day={day.date} className={`relative rounded-b-[10px] border border-black/10 ${off ? "bg-[#e9e7df]" : "bg-white"}`}
          style={{ height, backgroundImage: off ? undefined : `repeating-linear-gradient(to bottom, transparent 0, transparent ${ROW - 1}px, rgba(0,0,0,.07) ${ROW - 1}px, rgba(0,0,0,.07) ${ROW}px)` }}>
          {data.classes.filter(c => c.date === day.date).map(c => {
            const top = (minutes(c.startTime) - startHour * 60) / 60 * ROW, end = c.date === c.endDate ? minutes(c.endTime) : endHour * 60;
            return <ClassBlock key={c.id} c={c} t={t} language={language} onSelect={onSelect} className="absolute inset-x-1" style={{ top, height: Math.max(ROW, (end - minutes(c.startTime)) / 60 * ROW) }} />;
          })}
        </div>;
      })}
      {dayFooter && <><div />{data.days.map(day => <div key={day.date} className="pt-2 text-[11px]">{dayFooter(day)}</div>)}</>}
    </div>
  </div>;
}
export function DayList({ data, t, language, onSelect, dayFooter }) {
  return <ol className="grid gap-3 md:hidden" data-testid="schedule-list">{data.days.map(day => {
    const classes = data.classes.filter(c => c.date === day.date), off = day.closed || day.holiday;
    return <li key={day.date} className={`rounded-[14px] border border-black/10 p-3.5 ${off ? "bg-[#e9e7df]" : "bg-white"}`}>
      <div className="mb-2 flex items-center justify-between gap-2"><strong className="text-sm">{formatDay(day.date, language)}</strong><DayState day={day} t={t} /></div>
      {classes.length ? <div className="grid gap-2">{classes.map(c => <ClassBlock key={c.id} c={c} t={t} language={language} onSelect={onSelect} className="w-full" />)}</div> : <p className="text-xs text-brand-muted">{t("scNoClasses")}</p>}
      {dayFooter && <div className="mt-2 text-[11px]">{dayFooter(day)}</div>}
    </li>;
  })}</ol>;
}

// Side panel for one class: who is in it. The list is the Pipeline's batch filter (same rule, same order of truth).
export function ClassPanel({ selected, onClose, t, language }) {
  const auth = useStaff(), [detail, setDetail] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!selected) return undefined;
    let live = true; setDetail(null); setFailed(false);
    auth.callApi("/api/portal/schedule?class=" + encodeURIComponent(selected.id), { method: "GET" }).then(d => { if (live) setDetail(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [selected?.id]);
  const c = detail?.class || selected;
  return <Drawer open={Boolean(selected)} onClose={onClose} closeLabel={t("close")} title={c ? batchName(c, language) : ""} description={c ? `${formatDay(c.date, language)} · ${c.startTime}–${c.endTime}` : ""}
    footer={selected && <LinkButton variant="primary" href={`/portal/pipeline?batch=${encodeURIComponent(selected.id)}`}>{t("scSeeInPipeline")}</LinkButton>}>
    {failed && <ErrorState title={t("scPanelError")} body={t("ovLoadErrorBody")} />}
    {!detail && !failed && <p role="status" className="text-xs">{t("loading")}</p>}
    {detail && <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <ReadOnlyField label={t("scPanelSeats")} value={t("scSeats", { used: detail.class.reserved, capacity: detail.class.capacity })} />
        {detail.class.instructor && <ReadOnlyField label={t("scPanelInstructor")} value={detail.class.instructor} />}
        {detail.class.vehicle && <ReadOnlyField label={t("scPanelVehicle")} value={detail.class.vehicle} />}
      </div>
      <h3 className="text-sm font-extrabold">{t("scPanelLearners")}</h3>
      <DataTable rows={detail.learners} empty={<EmptyState title={t("scPanelEmpty")} />} columns={[
        { key: "name", header: t("name"), render: r => <Link className="font-bold text-brand-blue hover:opacity-80" href={`/portal/learners/${r.id}`}>{r.name}</Link> },
        { key: "licence", header: t("scColLicence"), render: r => LICENCE_LABEL[r.licenceClass] || r.licenceClass },
        { key: "stage", header: t("scColStage"), render: r => <>{t("stage_" + r.stage)}{r.hold && <span className="ml-1.5"><StatusChip tone="orange">{t("scOnHold")}</StatusChip></span>}</> },
        { key: "payment", header: t("scColPayment"), render: r => t("scPay_" + r.payment.status, { paid: r.payment.paidStages, total: r.payment.stages }) },
      ]} />
    </div>}
  </Drawer>;
}

// Learners waiting for a class. Read-only: placement stays automatic.
export function WaitingList({ data, t, language }) {
  const days = at => at ? Math.max(0, Math.floor((Date.parse(data.today + "T00:00:00+08:00") - Date.parse(new Date(+new Date(at) + 8 * 3600000).toISOString().slice(0, 10) + "T00:00:00+08:00")) / 86400000)) : null;
  return <Card title={t("scWaitingTitle")} aside={<strong>{data.waiting.length}</strong>}>
    <p className="mb-3 text-[11px] text-brand-muted">{t("scWaitingNote")}</p>
    {data.waiting.length > 0 && <p className="mb-3 text-xs font-bold" data-testid="waiting-no-preference">{t("scWaitingNoPreference", { n: data.waiting.filter(w => !w.preferredTimes?.length).length })}</p>}
    {data.waiting.length === 0 ? <p className="text-xs text-brand-muted">{t("scWaitingEmpty")}</p> : <ul className="grid gap-0" data-testid="waiting-list">{data.waiting.map(w => {
      const n = days(w.waitingSince);
      return <li key={w.id} className="border-b border-black/10 py-3 last:border-0">
        <div className="flex items-start justify-between gap-2"><Link className="text-xs font-bold text-brand-blue hover:opacity-80" href={`/portal/learners/${w.id}`}>{w.name}</Link><span className="text-[11px] font-bold">{LICENCE_LABEL[w.licenceClass] || w.licenceClass}</span></div>
        <p className="text-[11px] text-brand-muted">{n === null ? "" : n === 0 ? t("scWaitedToday") : t("scWaitedDays", { n })}</p>
        <div className="mt-1.5 flex flex-wrap gap-1">{w.preferredTimes.length ? w.preferredTimes.map(s => { const chip = slotText(s, data.availability, language); return <StatusChip key={s} tone={chip.offered ? "neutral" : "orange"}>{chip.label}</StatusChip>; }) : <span className="text-[11px] text-brand-muted">{t("scNoTimes")}</span>}</div>
      </li>;
    })}</ul>}
  </Card>;
}

export default function ScheduleWorkspace() {
  const auth = useStaff(), { t, language } = useStaffCopy();
  const [selected, setSelected] = useState(null), [week, setWeek] = useState(null), [data, setData] = useState(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const admin = auth.member?.role === "schoolAdmin";
  useEffect(() => {
    if (!admin) return undefined;
    let live = true; setFailed(false);
    auth.callApi("/api/portal/schedule" + (week ? "?week=" + week : ""), { method: "GET" }).then(d => { if (live) setData(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [admin, week, attempt, auth.member?.schoolId]);
  if (!auth.member) return null;
  if (!admin) return <p role="alert">{t("schoolAdminRequired")}</p>;
  const freeLine = day => day.open && day.waitingFree > 0 ? <span className="font-bold" data-testid={"free-" + day.date}>{t("scWaitingFree", { n: day.waitingFree })}</span> : null;
  const range = data ? t("scWeekOf", { from: formatDate(data.days[0].date, language), to: formatDate(data.days[6].date, language) }) : "";
  return <section className="grid gap-5">
    <PageHeader eyebrow={t("scEyebrow")} title={t("scTitle")} description={t("scDesc")} actions={<>
      <Button variant="secondary" disabled={!data} onClick={() => setWeek(data.prevWeek)}>{t("scPrev")}</Button>
      <Button variant="secondary" disabled={!data || data.weekStart === data.thisWeek} onClick={() => setWeek(data.thisWeek)}>{t("scThisWeek")}</Button>
      <Button variant="secondary" disabled={!data} onClick={() => setWeek(data.nextWeek)}>{t("scNext")}</Button>
    </>} />
    {failed && <ErrorState title={t("scLoadError")} body={t("ovLoadErrorBody")} retryLabel={t("retry")} onRetry={() => setAttempt(n => n + 1)} />}
    {!data && !failed && <p role="status" className="text-xs">{t("loading")}</p>}
    {data && <>
      {!data.hoursSet && <Notice>{t("scHoursNotSet")}</Notice>}
      {data.bounded && <Notice>{t("ovBounded")}</Notice>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card title={range} aside={t("scClassCount", { n: data.classes.length })}>
          {data.classes.length === 0 && <EmptyState title={t("scNoClassesWeek")} />}
          <WeekGrid data={data} t={t} language={language} onSelect={setSelected} dayFooter={freeLine} />
          <DayList data={data} t={t} language={language} onSelect={setSelected} dayFooter={freeLine} />
        </Card>
        <WaitingList data={data} t={t} language={language} />
      </div>
    </>}
    <ClassPanel selected={selected} onClose={() => setSelected(null)} t={t} language={language} />
  </section>;
}
