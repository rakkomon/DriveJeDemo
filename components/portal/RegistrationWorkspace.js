'use client';
import {useEffect,useState,useCallback,useRef} from 'react';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import {useAuth} from '@/lib/app/AuthContext';
import {DEFAULT_REGISTRATION_FIELDS} from '@/lib/app/registrationSchema';
import {WHATSAPP_TEMPLATES} from '@/lib/app/whatsappTemplates';
import {BackButton,Button,Card,Checkbox,Field,LinkButton,Notice,PageHeader,Select,TextInput} from './ui';
const KNOWN_STATUS=['not_started','draft','submitted','verified','needs_review','needs_fixing'];
const stepKeys=['stepIdentity','stepContact','stepLicences','stepReview'];
export function LearnerRegistration({id}){
  const auth=useAuth(),{t}=useStaffCopy();
  const api=useCallback(async(path,options={})=>{const response=await fetch('/api/registration'+path,{method:options.body?'POST':'GET',cache:'no-store',headers:{Authorization:`Bearer ${await auth.user.getIdToken()}`,'Content-Type':'application/json',...(options.key?{'Idempotency-Key':options.key}:{})},...(options.body?{body:JSON.stringify(options.body)}:{})});const data=await response.json();if(!response.ok)throw new Error(data.error);return data;},[auth.user]);
  if(auth.status!=='signedIn')return <p className="p-8">{t('regSignIn')}</p>;
  return <RegistrationForm key={`${auth.user.uid}-${id}`} id={id} api={api}/>;
}
export function OfficeRegistration({id}){
  const auth=useStaff(),{t}=useStaffCopy();
  const api=useCallback((path,options={})=>auth.callApi('/api/portal/registration'+path,{method:options.body?'POST':'GET',body:options.body,idempotencyKey:options.key}),[auth.callApi]);
  if(auth.status!=='signedIn'||auth.member?.role!=='schoolAdmin')return <p>{t('schoolAdminRequired')}</p>;
  return <RegistrationForm key={`${auth.member.schoolId}-${id}`} id={id} api={api} admin/>;
}
function RegistrationForm({id,api,admin=false}){
  const {t,language}=useStaffCopy();
  const [record,setRecord]=useState(null),[values,setValues]=useState({}),[step,setStep]=useState(0),[notice,setNotice]=useState(false),[reason,setReason]=useState('learner_correction'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[template,setTemplate]=useState('');
  const apiRef=useRef(api),keys=useRef({});apiRef.current=api;
  const load=useCallback(async()=>{try{setRecord(await apiRef.current('?id='+encodeURIComponent(id)));}catch(error){setMessage(t(admin?(['notFound','schoolAdminRequired','notSchoolStaff'].includes(error?.message)?'regStaff_'+error.message:'regStaffUnavailable'):'regUnavailable'));}},[id,admin]);
  useEffect(()=>{load();return()=>{keys.current={};};},[load]);
  async function save(action){setBusy(true);setMessage('');const body={id,revision:record.revision,values,action,...(admin?{reasonCode:reason}:{}),...(action==='submit'?{noticeVersion:notice?record.schema.noticeVersion:''}:{})};const signature=JSON.stringify(body);keys.current[signature]||=crypto.randomUUID();try{await apiRef.current('',{body,key:keys.current[signature]});setValues({});await load();setMessage(t('regSaved'));}catch(error){setMessage(t(admin&&error?.message==='registrationUnavailable'?'regStaffLocked':'regSaveError'));}finally{setBusy(false);}}
  // The office picks a template; the server fills it in the learner's language and audits the template ID only.
  const chosen=template||(record?.status==='verified'?'stagePayable':'finishRegistration');
  async function nudge(){setBusy(true);try{const result=await apiRef.current('',{body:{id,action:'nudge',template:chosen}});window.location.assign(result.url);}catch(error){setMessage(t(error?.message==='templateUnavailable'?'waNotApplicable':'regNudgeError'));}finally{setBusy(false);}}
  async function reveal(){setBusy(true);try{const result=await apiRef.current('',{body:{id,action:'reveal',purpose:'registration_review'}});setValues(result.values);}catch{setMessage(t('regRevealError'));}finally{setBusy(false);}}
  return <section className="mx-auto max-w-2xl space-y-5 p-5"><PageHeader back={admin?<BackButton href="/portal/learners">{t('navLearners')}</BackButton>:null} title={t(admin?'regReviewTitle':'regFinishTitle')}/>{message&&<Notice role="status">{message}</Notice>}{record?.pending&&<PendingRequest t={t} record={record}/>}{record&&!record.pending&&<>
    <p>{t('regStatusLine',{status:KNOWN_STATUS.includes(record.status)?t('regStatus_'+record.status):record.status,count:record.missingFieldIds.length})}</p>
    {!admin&&<><p>{t('regStepLine',{step:step+1,name:t(stepKeys[step])})}</p><progress className="w-full" max={4} value={step+1}/></>}
    {record.completed&&<Notice>{t('regStaffCompleted')}</Notice>}
    <Notice>{t('regRestricted')}</Notice>
    {admin&&<div className="flex flex-wrap items-end gap-2.5"><Field label={t('waTemplate')} hint={t('waNote')}><Select value={chosen} onChange={e=>setTemplate(e.target.value)}>{WHATSAPP_TEMPLATES.map(k=><option key={k} value={k}>{t('waTemplate_'+k)}</option>)}</Select></Field><Button variant="secondary" disabled={busy} onClick={nudge}>{t('regSendWhatsApp')}</Button></div>}
    {admin&&<Button variant="secondary" disabled={busy} onClick={reveal}>{t('regReveal')}</Button>}
    <form onSubmit={e=>e.preventDefault()} autoComplete="off" className="grid gap-4">{record.schema.fields.filter(f=>admin||f.step===step).map(f=><Field key={f.id} label={`${f.label[language]||f.label.en}${f.required?' *':''}`} hint={record.missingFieldIds.includes(f.id)?t('regNeeds'):undefined}><TextInput type={f.type} maxLength={500} value={values[f.id]??''} placeholder={record.presentFields.includes(f.id)?t('regKeepSaved'):''} onChange={e=>setValues(v=>({...v,[f.id]:e.target.value}))}/></Field>)}
      {admin&&<Field label={t('regReason')}><Select value={reason} onChange={e=>setReason(e.target.value)}><option value="learner_correction">{t('regReasonLearner')}</option><option value="evidence_verified">{t('regReasonEvidence')}</option><option value="vendor_mapping_fix">{t('regReasonExport')}</option></Select></Field>}
      {(!admin&&step===3)&&<><p>{t('regCheckAnswers')}</p><Checkbox label={t('regNoticeAck',{version:record.schema.noticeVersion})} checked={notice} onChange={e=>setNotice(e.target.checked)}/></>}
      <div className="flex flex-wrap gap-3">{!admin&&step>0&&<Button variant="secondary" onClick={()=>setStep(step-1)}>{t('back')}</Button>}<Button variant="secondary" disabled={busy} onClick={()=>save('draft')}>{t('saveDraft')}</Button>{!admin&&step<3&&<Button onClick={()=>setStep(step+1)}>{t('next')}</Button>}{!admin&&step===3&&<Button disabled={busy||!notice}  onClick={()=>save('submit')}>{t('submit')}</Button>}{admin&&<Button disabled={busy}  onClick={()=>save('verify')}>{t('verifyRegistration')}</Button>}</div>
    </form></>}</section>;
}
// Earlier requests have no monthly allocation until migrated.
function PendingRequest({t,record}){
  const declined = record.pending === 'declined';
  return <Notice role="status" title={t(declined?'regStaffDeclined':'slotLegacy')}>
    <p>{t(declined?'regStaffDeclinedNote':'slotLegacyNote')}</p>
    <div className="mt-3"><LinkButton size="sm" href="/portal/monthly-slots">{t('slotManage')}</LinkButton></div>
  </Notice>;
}
export function SchemaEditor(){
  const auth=useStaff(),{t,language}=useStaffCopy(),[version,setVersion]=useState(''),[noticeVersion,setNotice]=useState(''),[fields,setFields]=useState(DEFAULT_REGISTRATION_FIELDS),[message,setMessage]=useState('');
  if(auth.member?.role!=='schoolAdmin')return <p>{t('schoolAdminRequired')}</p>;
  async function save(e){e.preventDefault();try{await auth.callApi('/api/portal/registration',{body:{action:'schema',schema:{version,noticeVersion,fields}}});setMessage(t('regSchemaPublished'));}catch{setMessage(t('regSchemaError'));}}
  return <form onSubmit={save} className="max-w-3xl space-y-5"><h1 className="text-3xl font-bold">{t('regSchemaTitle')}</h1><label className="block">{t('regNewVersion')}<TextInput required value={version} onChange={e=>setVersion(e.target.value)}/></label><label className="block">{t('regNoticeVersion')}<TextInput required value={noticeVersion} onChange={e=>setNotice(e.target.value)}/></label>{fields.map((f,i)=><div className="rounded-xl border p-4" key={f.id}><strong>{f.label[language]||f.label.en}</strong><label className="block"><input type="checkbox" checked={f.required} onChange={e=>setFields(fields.map((a,j)=>i===j?{...a,required:e.target.checked}:a))}/> {t('regRequired')}</label><label className="block">{t('regExportHeading')}<TextInput value={f.exportColumn} onChange={e=>setFields(fields.map((a,j)=>i===j?{...a,exportColumn:e.target.value}:a))}/></label></div>)}<Button >{t('regPublish')}</Button><p role="status">{message}</p></form>;
}
