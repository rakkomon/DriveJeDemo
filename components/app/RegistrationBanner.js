'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {useAuth} from '@/lib/app/AuthContext';
import {PILOT_BOOKING} from '@/lib/launchDate';
export default function RegistrationBanner(){
  const auth=useAuth(),path=usePathname(),[id,setId]=useState(null);
  useEffect(()=>{let live=true;setId(null);if(!PILOT_BOOKING||auth.status!=='signedIn')return;
    async function load(){try{const response=await fetch('/api/enrolments',{cache:'no-store',headers:{Authorization:`Bearer ${await auth.user.getIdToken()}`}});if(!response.ok)return;const {enrolment}=await response.json();if(live)setId(enrolment?.status==='awaitingRegistration'?enrolment.id:null);}catch{/* Retry on focus; never expose cached identity. */}}
    load();window.addEventListener('focus',load);const interval=setInterval(load,30000);return()=>{live=false;window.removeEventListener('focus',load);clearInterval(interval);};
  },[auth.status,auth.user,path]);
  if(!id)return null;
  return <aside className="border-y border-black/10 bg-brand-yellow p-4 text-center"><Link className="font-bold underline" href={`/app/registration?id=${encodeURIComponent(id)}`}>Your place was accepted — finish registration / Permohonan diterima — lengkapkan pendaftaran</Link></aside>;
}
