'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import {PIPELINE_STAGES} from '@/lib/app/pipelineStages';
import {inBatch,ldlExpiringSoon,readyForNextStep,registrationSubmitted,registrationUnfinished} from '@/lib/app/todayRules';
import {formatDate} from '@/lib/portal/format';
import {Button,ErrorState,LinkButton,Notice,PageHeader,Select,StatusChip} from './ui';

// Filters the Today card links to (?filter=...). Same rules as the Today counts, so the numbers match.
export const FOCUS={submitted:r=>registrationSubmitted(r),unfinished:(r,now)=>registrationUnfinished(r,now),ready:r=>readyForNextStep(r),ldlExpiring:(r,now)=>ldlExpiringSoon(r,now)};
export function FocusNotice({focus,count,href,t}){return <Notice><span className="flex flex-wrap items-center justify-between gap-2"><span>{t('plFocus',{label:t('plFocus_'+focus),n:count})}</span><LinkButton size="sm" href={href}>{t('plFocusShowAll')}</LinkButton></span></Notice>;}

// Shared by the board and every stage view: loads the pipeline once, and sends commands with idempotency keys.
export function usePipelineData(){
  const auth=useStaff(),{t}=useStaffCopy(),[data,setData]=useState(null),[error,setError]=useState(false),[busy,setBusy]=useState(false),keys=useRef({}),seq=useRef(0);
  const admin=auth.member?.role==='schoolAdmin';
  const load=useCallback(async()=>{
    const current=++seq.current;setError(false);
    try{const result=await auth.callApi('/api/portal/pipeline',{method:'GET'});if(current===seq.current)setData(result);}catch{if(current===seq.current)setError(true);return;}
    // Placement reconciliation is best effort: the learner list above is already on screen if it is slow or fails.
    try{const done=await auth.callApi('/api/portal/pipeline',{body:{action:'reconcile'}});if(done.processed&&current===seq.current)setData(await auth.callApi('/api/portal/pipeline',{method:'GET'}));}catch{/* shown on the next refresh */}
  },[auth.callApi,auth.member?.schoolId]);
  useEffect(()=>{setData(null);if(admin)load();return()=>{seq.current++;};},[admin,auth.member?.schoolId]);
  // Returns {ok:true,result} or {ok:false,message}; the message is already in the viewer's language.
  async function command(body){
    setBusy(true);const signature=JSON.stringify(body);keys.current[signature]||=crypto.randomUUID();
    try{const result=await auth.callApi('/api/portal/pipeline',{body,idempotencyKey:keys.current[signature]});delete keys.current[signature];await load();return {ok:true,result};}
    catch(error){const key='plErr_'+error.message,text=t(key);return {ok:false,message:text===t('error')?t('plRefused'):text};}
    finally{setBusy(false);}
  }
  return {auth,admin,data,error,busy,load,command,t};
}

export default function PipelineWorkspace(){
  const {admin,data,error,load,t}=usePipelineData(),{language}=useStaffCopy(),[licence,setLicence]=useState('all'),[focus,setFocus]=useState(null),[batch,setBatch]=useState(null);
  useEffect(()=>{const f=new URLSearchParams(window.location.search).get('filter');if(['ready','ldlExpiring'].includes(f))setFocus(f);const b=new URLSearchParams(window.location.search).get('batch');if(/^[A-Za-z0-9_-]{1,128}$/.test(b||''))setBatch(b);},[]);
  if(!admin)return <p role="alert">{t('schoolAdminRequired')}</p>;
  const rows=(data?.rows||[]).filter(r=>licence==='all'||r.licenceClass===licence).filter(r=>!focus||FOCUS[focus](r,data.now)).filter(r=>!batch||inBatch(r,batch)),active=(data?.rows||[]).filter(r=>!r.completed).length;
  return <section className="grid gap-5">
    <PageHeader eyebrow={t('plEyebrow')} title={t('plTitle')} description={t('plDesc')} actions={<Button variant="secondary" onClick={load}>{t('plRefresh')}</Button>}/>
    {error&&<ErrorState title={t('plLoadError')} body={t('plLoadErrorBody')} retryLabel={t('retry')} onRetry={load}/>}
    {!data&&!error&&<p role="status" className="text-xs">{t('loading')}</p>}
    {data&&<>
      {data.bounded&&<Notice>{t('plBounded')}</Notice>}
      {focus&&<FocusNotice focus={focus} count={rows.length} href="/portal/pipeline" t={t}/>}
      {batch&&(()=>{const c=data.classes.find(k=>k.id===batch),label=c?`${c.type} · ${formatDate(new Date(+new Date(c.start)+8*3600000).toISOString().slice(0,10),language)}`:batch;return <Notice><span className="flex flex-wrap items-center justify-between gap-2"><span data-testid="batch-filter">{t('plFocusBatch',{label,n:rows.length})}</span><LinkButton size="sm" href="/portal/pipeline">{t('plFocusShowAll')}</LinkButton></span></Notice>;})()}
      <div className="flex flex-wrap items-center justify-between gap-3"><label className="inline-flex items-center gap-2.5 rounded-[10px] border border-black/15 bg-white px-3 py-1.5 text-xs">{t('plLicence')}<Select className="!min-h-8 !border-0 !py-1" value={licence} onChange={e=>setLicence(e.target.value)}><option value="all">{t('plAllClasses')}</option>{['D','DA','B2','BFULL'].map(c=><option key={c} value={c}>{c}</option>)}</Select></label><span className="text-xs text-brand-muted">{t('plActiveLine',{active,done:(data.rows.length-active)})}</span></div>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">{PIPELINE_STAGES.map(([key],i)=>{const here=rows.filter(r=>r.stage===key);return <Link key={key} href={`/portal/pipeline/${key}`} className="group flex min-h-[200px] flex-col rounded-[14px] border border-black/10 bg-[#f0efe8] p-3 no-underline hover:border-black focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-brand-blue">
        <span className="mb-3 flex items-start justify-between gap-2 text-[11px] font-extrabold"><span>{i+1}. {t('stage_'+key)}</span><span className="rounded-md bg-white px-1.5 py-px text-[10px]">{here.length}</span></span>
        {here.slice(0,3).map(r=><span key={r.id} className="my-1.5 block rounded-[10px] border border-black/10 bg-white p-2.5 text-[11px]"><strong className="block">{r.name}</strong><span className="text-[10px] text-brand-muted">{r.licenceClass}</span>{r.hold&&<span className="ml-1.5 align-middle"><StatusChip tone="orange">{t('plRegHold')}</StatusChip></span>}</span>)}
        {!here.length&&<span className="text-[11px] text-brand-muted">{t('plNone')}</span>}
        {here.length>3&&<span className="text-[10px] text-brand-muted">{t('plOthers',{n:here.length-3})}</span>}
        <span className="mt-auto inline-flex self-start rounded-full border border-black/15 bg-white px-3 py-1.5 pt-1.5 text-[11px] font-extrabold group-hover:bg-brand-cream">{t('plOpenStage')} →</span>
      </Link>;})}</div>
    </>}
  </section>;
}
