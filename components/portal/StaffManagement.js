"use client";
import { useEffect,useState } from "react";
import { POLICY } from "@/lib/policy";
import {useStaff,useStaffCopy} from "@/lib/portal/StaffContext";
import { Button, Card, Checkbox, DataTable, Drawer, EmptyState, ErrorState, Field, Notice, PageHeader, Person, RowActions, Select, StatusChip, Textarea, TextInput } from "./ui";

export default function StaffManagement(){
  const auth=useStaff(),{t,language}=useStaffCopy();
  const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[link,setLink]=useState(""),[message,setMessage]=useState(""),[confirmation,setConfirmation]=useState(null),[inviting,setInviting]=useState(false);
  async function load(){try{setError("");setData(await auth.callApi("/api/portal/staff",{method:"GET"}));}catch(e){setError(e.message);}}
  useEffect(()=>{if(auth.status==="signedIn"&&auth.member.role==="schoolAdmin")load();},[auth.status,auth.member?.role,auth.member?.schoolId]);
  if(auth.member?.role!=="schoolAdmin")return <p role="alert">{t("schoolAdminRequired")}</p>;
  async function invite(event){event.preventDefault();const f=event.currentTarget,form=new FormData(f);setBusy(true);setError("");setMessage("");setLink("");try{const result=await auth.callApi("/api/portal/staff/invite",{body:{email:form.get("email"),role:form.get("role"),licenceClasses:form.getAll("licenceClasses")}});setLink(result.inviteUrl);f.reset();setInviting(false);await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function action(path,body){setBusy(true);setError("");try{const result=await auth.callApi(path,{body});setMessage(result.authSyncPending?"pendingSync":"actionComplete");setConfirmation(null);await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  const pending=data?.invites.filter(i=>i.status==="pending")||[];
  const when=value=>new Date(value).toLocaleString(language==="bm"?"ms-MY":"en-MY",{timeZone:"Asia/Kuala_Lumpur"});
  const columns=[
    {key:"name",header:t("name"),render:s=><Person name={s.name} sub={s.email}/>},
    {key:"role",header:t("role"),render:s=><><StatusChip tone={s.role==="schoolAdmin"?"dark":s.role==="instructor"?"blue":"yellow"}>{t(s.role)}</StatusChip>{s.licenceClasses.length>0&&<small className="mt-1 block text-[10px] text-brand-muted">{s.licenceClasses.join(", ")}</small>}</>},
    {key:"status",header:t("status"),render:s=><StatusChip tone={s.active?"dark":"plain"}>{t(s.active?"active":"inactive")}</StatusChip>},
    {key:"actions",header:"",align:"right",render:s=>s.active&&s.id!==auth.user.uid?<RowActions><Button size="sm" variant="danger" onClick={()=>setConfirmation(s)}>{t("deactivate")}</Button></RowActions>:null},
  ];
  return <section className="grid gap-5">
    <PageHeader eyebrow={t("staffEyebrow")} title={t("staffTitle")} description={t("staffDesc")} actions={<Button onClick={()=>setInviting(true)}>{t("staffInviteTitle")}</Button>}/>
    {error&&<ErrorState title={t(error)} retryLabel={t("retry")} onRetry={load}/>}
    {message&&<Notice role="status">{t(message)}</Notice>}
    {link&&<Card title={t("staffLinkReady")}><p className="text-xs leading-6">{t("linkHint",{days:POLICY.inviteValidDays})}</p><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]"><TextInput aria-label={t("staffLinkReady")} value={link} readOnly/><Button onClick={async()=>{try{await navigator.clipboard.writeText(link);setMessage("copied");}catch{setMessage("inviteCopyFailed");}}}>{t("copy")}</Button></div></Card>}
    {!data&&!error&&<p role="status" className="text-xs">{t("loading")}</p>}
    {data&&<>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card title={`${t("staffList")} · ${data.staff.length}`}><DataTable columns={columns} rows={data.staff} empty={<EmptyState title={t("none")}/>}/></Card>
        <Card title={t("staffRoles")}><DataTable rowKey={r=>r.role} columns={[{key:"role",header:t("role"),render:r=>t(r.role)},{key:"amounts",header:t("staffAmounts"),render:r=>r.amounts},{key:"ic",header:t("staffIc"),render:r=>r.ic}]} rows={[{role:"schoolAdmin",amounts:t("yes"),ic:t("staffAdminSees")},{role:"instructor",amounts:t("staffNever"),ic:t("staffNever")}]}/></Card>
      </div>
      <Card title={t("pending")}>{pending.length===0?<p className="text-xs">{t("none")}</p>:<DataTable rowKey={i=>i.id} rows={pending} columns={[{key:"email",header:t("email"),render:i=><strong className="break-all">{i.email}</strong>},{key:"role",header:t("role"),render:i=>t(i.role)},{key:"expires",header:t("expires"),render:i=>when(i.expiresAt)},{key:"actions",header:"",align:"right",render:i=><RowActions><Button size="sm" variant="danger" disabled={busy} onClick={()=>action("/api/portal/invites/revoke",{tokenHash:i.id})}>{t("revoke")}</Button></RowActions>}]}/>}</Card>
      {data.reassignment.length>0&&<Notice title={t("needsReassignment")}>{t("reassignmentHint")}<ul className="mt-2 list-inside list-disc">{data.reassignment.map(p=><li key={p.id}>{p.name}</li>)}</ul></Notice>}
    </>}
    <Drawer open={inviting} onClose={()=>setInviting(false)} closeLabel={t("close")} title={t("staffInviteTitle")} description={t("staffInviteDesc")} footer={<><Button variant="secondary" onClick={()=>setInviting(false)}>{t("cancel")}</Button><Button type="submit" form="invite-form" disabled={busy}>{t(busy?"working":"inviteAction")}</Button></>}>
      <form id="invite-form" onSubmit={invite} className="grid gap-4"><Field label={t("email")}><TextInput name="email" type="email" maxLength={254} required/></Field><Field label={t("role")}><Select name="role" defaultValue="instructor">{POLICY.roles.map(role=><option key={role} value={role}>{t(role)}</option>)}</Select></Field><fieldset><legend className="mb-2 text-xs font-bold">{t("licences")}</legend><div className="flex flex-wrap gap-2">{["D","DA","B2","BFULL"].map(c=><Checkbox key={c} name="licenceClasses" value={c} label={c}/>)}</div></fieldset></form>
    </Drawer>
    <Drawer open={!!confirmation} onClose={()=>setConfirmation(null)} closeLabel={t("close")} title={`${t("deactivate")}: ${confirmation?.name||""}`} description={t("deactivateQuestion")} footer={<><Button variant="secondary" onClick={()=>setConfirmation(null)}>{t("cancel")}</Button><Button type="submit" form="deactivate-form" variant="dangerSolid" disabled={busy}>{t("confirm")}</Button></>}>
      <form id="deactivate-form" className="grid gap-4" onSubmit={e=>{e.preventDefault();action(`/api/portal/staff/${encodeURIComponent(confirmation.id)}/deactivate`,{reason:new FormData(e.currentTarget).get("reason")});}}><Field label={t("reason")}><Textarea name="reason" minLength={3} maxLength={300} required/></Field></form>
    </Drawer>
  </section>;
}
