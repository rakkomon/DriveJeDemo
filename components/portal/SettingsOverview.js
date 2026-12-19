'use client';
import {useEffect,useState} from 'react';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import MissingSetupAnswers from './MissingSetupAnswers';
import {Button,Card,ErrorState,LinkButton,Notice,PageHeader,StatusChip} from './ui';

// Card id -> route. A null route means the screen is not built; the card then shows its status without a button.
const ROUTES={profile:'/portal/settings/profile',packages:'/portal/settings/packages',stages:'/portal/settings/packages',registration:'/portal/settings/registration',staff:'/portal/settings/staff',vehicles:'/portal/settings/vehicles',hours:'/portal/settings/hours',exports:'/portal/exports',notifications:null};
const TONES={complete:'dark',needs_answer:'orange',not_started:'plain'};
export default function SettingsOverview(){
  const auth=useStaff(),{t}=useStaffCopy(),[state,setState]=useState(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0),[showImport,setShowImport]=useState(false);
  useEffect(()=>{let live=true;setState(null);setError(false);if(auth.member?.role==='schoolAdmin')auth.callApi('/api/portal/setup-readiness',{method:'GET'}).then(data=>{if(live)setState(data);}).catch(()=>{if(live)setError(true);});return()=>{live=false;};},[auth.member?.schoolId,refresh]);
  if(auth.member?.role!=='schoolAdmin')return <p role="alert">{t('schoolAdminRequired')}</p>;
  return <section className="grid gap-5">
    <PageHeader eyebrow={t('soEyebrow')} title={t('soTitle')} description={t('soDesc')} actions={<Button variant="secondary" onClick={()=>setRefresh(n=>n+1)}>{t('refreshAction')}</Button>}/>
    {error?<ErrorState title={t('soUnavailable')} body={t('soUnavailableBody')} retryLabel={t('retry')} onRetry={()=>setRefresh(n=>n+1)}/>:!state?<p role="status" className="text-xs">{t('soLoading')}</p>:<>
      <Card><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-display text-lg font-extrabold">{t('soProgress')}</h2><p className="mt-1.5 text-xs text-brand-muted">{t('soChecks',{complete:state.complete,total:state.total})}</p></div><strong className="font-display text-[32px] tabular-nums">{Math.round(state.complete/state.total*100)}%</strong></div><progress aria-label={t('soProgress')} className="mt-4 h-2 w-full accent-black" value={state.complete} max={state.total}/><p className="mt-3 text-xs text-brand-muted">{t('soTracks')}</p>{state.bounded&&<p className="mt-1 text-xs">{t('soBounded')}</p>}</Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{state.cards.map(card=>{const href=ROUTES[card.id];return <Card key={card.id} as="article" className="flex flex-col"><h3 className="text-[15px] font-bold">{t('sc_'+card.id)}</h3><p className="mb-4 mt-2 min-h-9 text-xs text-brand-muted">{t('scd_'+card.id)}</p><div className="mt-auto flex flex-wrap items-center justify-between gap-3"><StatusChip tone={TONES[card.status]}>{t('soStatus_'+card.status)}{card.missingCount>0&&card.status!=='not_started'?` · ${t('soRemaining')}`:''}</StatusChip>{href&&<LinkButton href={href} size="sm">{t('soReview')}</LinkButton>}</div></Card>;})}</div>
    </>}
    <Card title={t('soImportTitle')} aside={<Button size="sm" variant="secondary" aria-expanded={showImport} onClick={()=>setShowImport(v=>!v)}>{t(showImport?'soImportHide':'soImportShow')}</Button>}>{showImport?<MissingSetupAnswers/>:<Notice>{t('suIntro')}</Notice>}</Card>
  </section>;
}
