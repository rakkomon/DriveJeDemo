"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { safePortalNext } from "@/lib/portal/staffNavigation";
import { safeAuthErrorCode,staffErrorKey } from "@/lib/portal/authErrors";
import { Button } from "./ui";

export default function StaffSignIn({finish=false,invitePath}) {
  const auth=useStaff(),{t}=useStaffCopy(),router=useRouter();
  const [email,setEmail]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[errorCode,setErrorCode]=useState("");
  useEffect(()=>{if(finish)setEmail(auth.rememberedEmail());},[finish]);
  async function submit(event){
    event.preventDefault();setBusy(true);setMessage("");setErrorCode("");
    try{
      if(finish){
        if(!auth.isEmailLink(window.location.href))throw new Error("signInRequired");
        await auth.finishLink(email.trim(),window.location.href);
        router.replace(safePortalNext(new URLSearchParams(window.location.search).get("next")));
      } else {await auth.sendLink(email.trim(),invitePath||"/portal");setMessage("sent");}
    }catch(error){setMessage(staffErrorKey(error));setErrorCode(safeAuthErrorCode(error));}finally{setBusy(false);}
  }
  return <section><p className="text-xs font-bold uppercase tracking-widest">{t("portal")}</p><h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">{t(finish?"finish":"signIn")}</h1><p className="mt-4 leading-7 text-neutral-700">{t(finish?"finishBody":"intro")}</p>
    {!auth.configReady&&<p role="alert" className="mt-5 rounded-2xl border border-black/10 bg-brand-cream p-4">{t("unconfigured")}</p>}
    {auth.status==="notStaff"&&!invitePath&&<p role="alert" className="mt-5 rounded-2xl bg-brand-cream p-4">{t("restricted")}</p>}
    {["error","unconfigured"].includes(auth.status)&&auth.configReady&&<div role="alert" className="mt-5 rounded-2xl border border-black/15 bg-brand-cream p-4"><p>{t(auth.errorKey||"serviceUnavailable")}</p>{auth.errorCode&&<p className="mt-2 text-xs">{t("errorCode")}: {auth.errorCode}</p>}</div>}
    <form onSubmit={submit} className="surface mt-7 space-y-5 rounded-3xl p-6"><label className="block text-sm font-bold" htmlFor="staff-email">{t("email")}</label><input id="staff-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} className="min-h-12 w-full rounded-2xl border border-black/15 bg-white px-4"/><button disabled={busy||!auth.configReady} className="min-h-12 w-full rounded-full bg-black px-5 py-3 text-sm font-bold text-brand-yellow disabled:opacity-50">{t(busy?"working":finish?"finish":"send")}</button>
      {!finish&&<button type="button" disabled={busy||!auth.configReady} onClick={async()=>{setBusy(true);setMessage("googleWaiting");setErrorCode("");try{await auth.google();setMessage("");}catch(error){setMessage(staffErrorKey(error));setErrorCode(safeAuthErrorCode(error));}finally{setBusy(false);}}} className="min-h-12 w-full rounded-full border border-black/15 px-5 py-3 text-sm font-bold disabled:opacity-50">{t("google")}</button>}
      {message&&<p role="status" className="text-sm leading-6">{t(message)}{errorCode&&<span className="mt-2 block text-xs">{t("errorCode")}: {errorCode}</span>}</p>}
    </form>{auth.user&&<div className="mt-5"><Button variant="secondary" onClick={()=>auth.signOut()}>{t("signOut")}</Button></div>}
  </section>;
}
