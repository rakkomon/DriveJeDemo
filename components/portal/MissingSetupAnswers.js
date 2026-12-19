'use client';
import {useEffect,useState} from 'react';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
export default function MissingSetupAnswers(){
  const auth=useStaff(),{t}=useStaffCopy(),[items,setItems]=useState([]),[error,setError]=useState(false);
  useEffect(()=>{let live=true;if(auth.status==='signedIn'&&auth.member?.role==='schoolAdmin')auth.callApi('/api/portal/setup?kind=onboarding',{method:'GET'}).then(result=>{if(live)setItems(result.records.flatMap(row=>row.missingFields||[]));}).catch(()=>{if(live)setError(true);});return()=>{live=false;};},[auth.status,auth.member?.schoolId]);
  if(auth.member?.role!=='schoolAdmin')return null;
  return <section className="mt-8"><h2 className="text-xl font-bold">{t('missingTitle')}</h2><p>{t('missingIntro')}</p>{error?<p>{t('missingError')}</p>:items.length?<ul className="mt-3 list-disc pl-6">{items.map((item,i)=><li key={i}>{item.replaceAll('.', ' › ')}</li>)}</ul>:<p>{t('missingEmpty')}</p>}</section>;
}
