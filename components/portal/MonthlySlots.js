"use client";
import {useEffect, useRef, useState} from "react";
import {useStaff, useStaffCopy} from "@/lib/portal/StaffContext";
import {MAX_SLOTS, monthLabel, slotsProblem} from "@/lib/app/monthlySlots";
import {formatDateTime} from "@/lib/portal/format";
import {Button, Card, Checkbox, DataTable, Drawer, EmptyState, Field, Notice, PageHeader, Person, Select, StatusChip, TextInput} from "./ui";
import PortalIcon from "./PortalIcon";

const endpoint = "/api/portal/monthly-slots";
const stateKey = {open: "slotOpen", full: "slotFull", notOpen: "slotClosed"};

function EditSlots({data, learner, onClose, onSaved}) {
  const {t, language} = useStaffCopy(), auth = useStaff();
  const source = data.months.find(m => m.month === data.month);
  const options = data.months.filter(m => m.month !== source.month && m.remaining);
  const [value, setValue] = useState(learner ? options[0]?.month || "" : String(source.slots ?? ""));
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const slots = /^\d+$/.test(value) ? Number(value) : NaN;
  const problem = learner ? null : slotsProblem(slots, source.taken);
  const confirm = learner || source.slots === null || slots > source.slots;
  const disabled = busy || !value || problem || (!learner && slots === source.slots) || (confirm && !confirmed);
  function change(e) {
    setValue(e.target.value);
    setConfirmed(false);
    setError("");
  }
  async function save() {
    if (disabled) return;
    setBusy(true);
    try {
      const body = {month: source.month, revision: source.revision, confirmed, ...(learner
        ? {action: "move", destination: value, id: learner.id}
        : {action: "allocate", slots})};
      const result = await auth.callApi(endpoint, {body});
      onSaved(result.month, learner ? "slotMoved" : "slotSaved");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return <Drawer open title={t(learner ? "slotMoveTitle" : source.slots === null ? "slotSet" : "slotEdit")}
    description={[learner?.name, monthLabel(source.month, language)].filter(Boolean).join(" · ")}
    onClose={() => !busy && onClose()} closeLabel={t("close")}
    footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>{t("cancel")}</Button>
      <Button disabled={Boolean(disabled)} onClick={save}>{t(busy ? "working" : learner ? "slotMove" : "slotSave")}</Button></>}>
    {learner ? <>
      <Field label={t("slotTo")}><Select value={value} onChange={change} disabled={busy}>
        {options.map(m => <option key={m.month} value={m.month}>{t("slotDestination", {month: monthLabel(m.month, language), n:m.remaining})}</option>)}
      </Select></Field>
      <Notice>{t(options.length ? "slotMoveNote" : "slotNone")}</Notice>
    </> : <>
      <Field label={t("slotTotal")} error={value && problem ? t(problem) : ""}>
        <TextInput type="number" min={source.taken} max={MAX_SLOTS} step="1" value={value} onChange={change} disabled={busy}/>
      </Field>
      <p className="text-sm">{t("slotMinimum", {n: source.taken})}</p>
      <Notice>{t("slotWarning")}</Notice>
    </>}
    {confirm && <Checkbox checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)} label={t(learner ? "slotConsent" : "slotConfirm")}/>}
    {error && <Notice tone="error">{t(error)}</Notice>}
  </Drawer>;
}

export default function MonthlySlots() {
  const auth = useStaff(), {t, language} = useStaffCopy();
  const [data, setData] = useState(null), [editor, setEditor] = useState(null);
  const [message, setMessage] = useState(""), [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const admin = auth.member?.role === "schoolAdmin";
  async function load(month = "current", success = "") {
    const request = ++seq.current;
    setLoading(true);
    setError("");
    setMessage(success);
    try {
      const response = await auth.callApi(endpoint + "?month=" + month, {method:"GET"});
      if (seq.current === request) setData(response);
    } catch (e) {
      if (seq.current === request) setError(e.message);
    } finally {
      if (seq.current === request) setLoading(false);
    }
  }
  useEffect(() => {
    if (admin) load();
    return () => { seq.current++; };
  }, [admin, auth.member?.schoolId]);
  useEffect(() => {
    if (!data || editor || error || loading) return;
    const timer = setTimeout(() => load(data.month), 30000);
    return () => clearTimeout(timer);
  }, [data, editor, error, loading]);
  if (!admin) return <Notice>{t("schoolAdminRequired")}</Notice>;
  const current = data?.months.find(m => m.month === data.month);
  return <section>
    <PageHeader eyebrow={t("slotHorizon")} title={t("navSlots")} description={t("slotIntro")}
      actions={<Button variant="secondary" disabled={loading} onClick={() => load(data?.month)}><PortalIcon name="refresh" size={16}/>{t("refreshAction")}</Button>}/>
    {error && <Notice tone="error">{t(error)}</Notice>}
    {message && <p role="status" className="mb-4 text-sm font-semibold">{t(message)}</p>}
    {!data && loading && <p role="status">{t("loading")}</p>}
    {data && <>
      <div role="group" aria-label={t("slotMonths")} className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {data.months.map(m => {
          const active = m.month === data.month;
          return <button type="button" key={m.month} aria-pressed={active} onClick={() => load(m.month)}
            className={`rounded-2xl border p-4 text-left transition-colors ${active ? "border-black bg-brand-yellow" : m.slots === null ? "border-dashed border-black/25 hover:bg-white" : "border-black/10 bg-white hover:bg-brand-cream"}`}>
            <span className="block text-sm font-semibold">{monthLabel(m.month, language)}</span>
            <strong className="mt-3 block text-lg tracking-tight">{m.state === "open" ? t("slotLeft",{n:m.remaining}) : t(stateKey[m.state])}</strong>
            <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-black/10">
              <span className={`block h-full rounded-full ${active || !m.remaining ? "bg-black" : "bg-brand-yellow"}`} style={{width: (m.slots ? 100*m.taken/m.slots : 0)+"%"}}/>
            </span>
            <span className="mt-2 block text-xs">{m.slots === null ? t("slotSet") : t("slotUsed",{n:m.taken,total:m.slots})}</span>
          </button>;
        })}
      </div>
      <Card title={monthLabel(current.month, language)} aria-busy={loading}
        aside={<Button disabled={loading || Boolean(error)} onClick={() => setEditor({})}>{t(current.slots === null ? "slotSet" : "slotEdit")}</Button>}>
        <dl className="mb-4 grid grid-cols-2 gap-4 rounded-xl bg-brand-cream p-5 sm:grid-cols-4">
          {[["slotTotal",current.slots],["slotBooked",current.booked],["slotHeld",current.held],["slotAvailable",current.remaining]].map(([key,n]) =>
            <div key={key}><dt className="text-xs font-semibold">{t(key)}</dt><dd className="mt-1 text-2xl font-semibold">{n ?? "—"}</dd></div>)}
        </dl>
        <p className="mb-5 text-[13px] leading-5 text-brand-muted">{t("slotHoldNote")}</p>
        <DataTable rows={data.bookings} empty={<EmptyState title={t("slotEmpty")}/>} columns={[
          {key:"name", header:t("name"), render:b=><Person name={b.name}/>},
          {key:"class", header:t("ovColClass"), render:b=>b.licenceClass},
          {key:"status", header:t("slotBooking"), render:b=><StatusChip tone={b.status === "held" ? "yellow" : "dark"}>{t(b.status === "held" ? "slotHeld" : "slotBooked")}</StatusChip>},
          {key:"payment", header:t("slotPayment"), render:b=><>{t(b.payment)}{b.expiresAt && <small className="block">{t("slotExpires",{time:formatDateTime(new Date(b.expiresAt),language)})}</small>}</>},
          {key:"move", header:"", align:"right", render:b=>b.status === "secured" && <Button disabled={loading || Boolean(error)} variant="secondary" size="sm" onClick={()=>setEditor({learner:b})}>{t("slotMove")}</Button>},
        ]}/>
      </Card>
      {editor && <EditSlots data={data} learner={editor.learner} onClose={()=>setEditor(null)}
        onSaved={(month,notice)=>{setEditor(null);load(month,notice);}}/>}
    </>}
  </section>;
}
