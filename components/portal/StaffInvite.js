"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStaff,useStaffCopy } from "@/lib/portal/StaffContext";
import StaffSignIn from "./StaffSignIn";
import { Button } from "./ui";

export default function StaffInvite({token}) {
  const auth=useStaff(),{t}=useStaffCopy(),router=useRouter();const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  if(auth.status==="loading")return <p role="status">{t("loading")}</p>;
  if(!auth.user)return <StaffSignIn invitePath={`/portal/invite/${token}`}/>;
  async function accept(){setBusy(true);setMessage("");try{
    await auth.callApi("/api/invites/accept",{body:{token}});await auth.refreshMembership();router.replace("/portal");
  }catch(error){setMessage(error.message);}finally{setBusy(false);}}
  return <section><h1 className="font-display text-3xl font-extrabold">{t("acceptTitle")}</h1><p className="mt-4 text-neutral-700">{t("acceptBody")}</p><p className="mt-5 break-words text-sm">{t("selectedEmail")}: <strong>{auth.user.email}</strong></p><div className="mt-7 flex flex-wrap gap-3"><Button disabled={busy} onClick={accept}>{t(busy?"accepting":"accept")}</Button><Button variant="secondary" onClick={()=>auth.signOut()}>{t("signOut")}</Button></div>{message&&<p role="alert" className="mt-5">{t(message)}</p>}</section>;
}
