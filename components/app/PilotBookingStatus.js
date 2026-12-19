"use client";
import { useStaffCopy } from "@/lib/portal/StaffContext";
import { formatRinggit } from "@/lib/app/pricing";
import {useState,useRef} from 'react';
import {useAuth} from '@/lib/app/AuthContext';

export default function PilotBookingStatus({ enrolment }) {
  const { t } = useStaffCopy();
  const auth=useAuth(), [error,setError]=useState(''),[busy,setBusy]=useState(false),keysRef=useRef({});
  async function respond(action){
    setBusy(true);setError('');
    try{
      keysRef.current[action] ||= crypto.randomUUID();
      const response=await fetch('/api/booking-offers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${await auth.user.getIdToken()}`,'Idempotency-Key':keysRef.current[action]},body:JSON.stringify({bookingId:enrolment.bookingId,revision:enrolment.bookingRevision,action})});
      const data=await response.json();if(!response.ok)throw new Error(data.error);
      window.location.reload();
    }catch{setError('Could not update the offer. Refresh to check its current status.');setBusy(false);}
  }
  const keys = { awaitingRegistration: "bookingRegistration", awaitingSchool: "bookingAwaitingSchool", awaitingPayment: "bookingAwaitingPayment",
    awaitingInstructor: "bookingAwaitingInstructor", active: "bookingActive", declined: "bookingDeclined" };
  return <div className="space-y-4">
    <h2 className="font-display text-2xl font-extrabold">{enrolment.snapshot.name}</h2>
    <p>{t(keys[enrolment.status] || "status")}</p>
    <p>{t("bookingTotal")}: {formatRinggit(enrolment.snapshot.totalSen)}</p>

    {error&&<p role="alert">{error}</p>}
    {enrolment.stages?.filter(stage => stage.status === "due").map(stage => <p key={stage.id}>{t("bookingDue")}: {formatRinggit(stage.dueSen)}</p>)}
    <p>{t("bookingNoAutoPayment")}</p>
  </div>;
}
