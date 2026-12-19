'use client';
import {useEffect,useMemo,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {PIPELINE_STAGES} from '@/lib/app/pipelineStages';
import {COMPUTER_TESTS,FAIL_REASONS,HOURS_STAGES,computerTestPassed,hoursLabel,ldlExpiry,ldlStatus,minimumMinutes} from '@/lib/app/jpjRequirements';
import {formatDate,formatDateTime} from '@/lib/portal/format';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import {FOCUS,FocusNotice,usePipelineData} from './PipelineWorkspace';
import {waitingForClass} from '@/lib/app/todayRules';
import {BackButton,Button,Card,Checkbox,DataTable,Drawer,EmptyState,ErrorState,Field,IdChip,LinkButton,Notice,PageHeader,PillTabs,Person,ReadOnlyField,RowActions,Segmented,Select,StatCard,StatGrid,StatusChip,Textarea,TextInput} from './ui';

const REASONS=['learner_requested','school_rescheduled','capacity_reconciliation','missed_class','correction'];
const MYT=ms=>new Date(+ms+8*3600000).toISOString().slice(0,10);
const classDay=c=>MYT(new Date(c.start));

export default function StageView({stage}){
  const {admin,data,error,busy,load,command,t}=usePipelineData(),{language}=useStaffCopy();
  const index=PIPELINE_STAGES.findIndex(s=>s[0]===stage);
  const [search,setSearch]=useState(''),focusParam=useSearchParams()?.get('filter'),focus=Object.hasOwn(FOCUS,focusParam||'')?focusParam:null;
  if(!admin)return <p role="alert">{t('schoolAdminRequired')}</p>;
  const rows=(data?.rows||[]),here=rows.filter(r=>r.stage===stage).filter(r=>!focus||FOCUS[focus](r,data.now)).filter(r=>!search.trim()||r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const nav=PIPELINE_STAGES.map(([key],i)=>({key,label:`${t('stage_'+key)}`,count:rows.filter(r=>r.stage===key).length,href:`/portal/pipeline/${key}`}));
  const shared={rows:here,all:rows,data,busy,command,load,t,language,stage,search,setSearch,today:data?MYT(new Date(data.now)):''};
  return <section className="grid gap-5">
    <PageHeader back={<BackButton href="/portal/pipeline">{t('navPipeline')}</BackButton>} eyebrow={t('plStageOf',{n:index+1,total:PIPELINE_STAGES.length})} title={t('stage_'+stage)} badge={<StatusChip tone="yellow" className="!text-[11px]">{t('plCount',{n:rows.filter(r=>r.stage===stage).length})}</StatusChip>}
      description={stage==='kpp01_theory'?t('plIntakesNote'):undefined}/>
    <PillTabs label={t('plStages')} value={stage} tabs={nav.map(n=>({key:n.key,label:n.label,count:n.count,href:n.href}))} className="!mb-0"/>
    {focus&&data&&<FocusNotice focus={focus} count={here.length} href={`/portal/pipeline/${stage}`} t={t}/>}
    {error&&<ErrorState title={t('plLoadError')} body={t('plLoadErrorBody')} retryLabel={t('retry')} onRetry={load}/>}
    {!data&&!error&&<p role="status" className="text-xs">{t('loading')}</p>}
    {data&&(stage==='registered'?<RegisteredView {...shared}/>:stage==='kpp01_theory'?<Kpp01View {...shared}/>:stage==='ldl'?<LdlView {...shared}/>:HOURS_STAGES.includes(stage)?<HoursView {...shared}/>:stage==='pdl'?<PdlView {...shared}/>:<ResultView {...shared}/>)}
  </section>;
}

function LearnerTable({columns,rows,t,search,setSearch,empty}){
  return <Card title={t('plLearnersIn')} aside={<TextInput type="search" aria-label={t('plSearch')} placeholder={t('plSearch')} value={search} onChange={e=>setSearch(e.target.value)} className="!w-48"/>}>
    <DataTable columns={columns} rows={rows} empty={empty||<EmptyState title={t('plNone')}/>}/></Card>;
}
const learnerCol=(t)=>({key:'name',header:t('plColLearner'),render:r=><Person name={r.name} sub={r.licenceClass}/>});

// ---------- Registered ----------
function RegisteredView({rows,t,search,setSearch}){
  const status=r=>r.hold?['orange','plRegHold']:!r.registrationVerified?['yellow','plRegNeedReg']:!r.firstStagePaid?['yellow','plRegNeedPay']:r.intakeId?['dark','plRegPlaced']:['dark','plRegReady'];
  const count=k=>rows.filter(r=>status(r)[1]===k).length;
  return <>
    <Notice>{t('plRegIntro')}</Notice>
    <StatGrid><StatCard accent label={t('plStatReady')} value={count('plRegReady')}/><StatCard label={t('plStatWaitReg')} value={count('plRegNeedReg')}/><StatCard label={t('plStatWaitPay')} value={count('plRegNeedPay')}/></StatGrid>
    <LearnerTable t={t} rows={rows} search={search} setSearch={setSearch} columns={[learnerCol(t),{key:'status',header:t('plColStatus'),render:r=>{const [tone,key]=status(r);return <StatusChip tone={tone}>{t(key)}</StatusChip>;}},{key:'a',header:'',align:'right',render:r=><RowActions><LinkButton size="sm" href={`/portal/learners/${r.id}`}>{t('plReviewReg')}</LinkButton>{r.registrationVerified&&r.firstStagePaid&&!r.intakeId&&<LinkButton size="sm" href={`/portal/pipeline/kpp01_theory?learner=${r.id}`}>{t('plGoIntake')}</LinkButton>}</RowActions>}]}/>
  </>;
}

// ---------- KPP01 theory: weekly intakes live here ----------
function Kpp01View({rows,all,data,busy,command,load,t,language,search,setSearch}){
  const params=useSearchParams(),preselect=params?.get('learner')||'';
  const classes=useMemo(()=>data.classes.filter(c=>c.type==='KPP01').sort((a,b)=>a.start.localeCompare(b.start)),[data.classes]);
  const today=MYT(new Date(data.now));
  const defaultClass=(classes.find(c=>classDay(c)>=today)||classes.at(-1))?.id||'';
  const [selected,setSelected]=useState(defaultClass),[attendance,setAttendance]=useState({}),[saved,setSaved]=useState({}),[message,setMessage]=useState(''),[drawer,setDrawer]=useState(preselect?'assign':'');
  const [assign,setAssign]=useState({learner:preselect,to:'',reason:'learner_requested',evidence:''}),[week,setWeek]=useState({from:'',weeks:1,capacity:''}),[seats,setSeats]=useState({capacity:'',status:'open'});
  useEffect(()=>{if(!selected&&defaultClass)setSelected(defaultClass);},[defaultClass]);
  const klass=classes.find(c=>c.id===selected),started=klass&&new Date(klass.start)<=new Date(data.now);
  const auth=useStaff();
  useEffect(()=>{setAttendance({});setSaved({});if(klass&&started)auth.callApi(`/api/portal/pipeline?attendance=${encodeURIComponent(klass.id)}`,{method:'GET'}).then(r=>{setAttendance(r.attendance);setSaved(r.attendance);}).catch(()=>{});},[selected,started]);
  const roster=all.filter(r=>r.intakeId===selected&&(!search.trim()||r.name.toLowerCase().includes(search.trim().toLowerCase())));
  const waiting=all.filter(waitingForClass);
  const openClasses=classes.filter(c=>c.status==='open'&&new Date(c.start)>new Date(data.now));
  const used=classes.filter(c=>c.status==='open'||c.reservedCount).reduce((n,c)=>n+(c.reservedCount||0),0);
  const marked=Object.keys(attendance).length,present=Object.values(attendance).filter(v=>v==='present').length,absent=Object.values(attendance).filter(v=>v==='absent').length;
  const chosen=classes.find(c=>c.id===assign.to),left=chosen?chosen.capacity-chosen.reservedCount:0;
  const state=c=>c.status==='closed'?['plain','plClosed']:classDay(c)===today?['yellow','plToday']:classDay(c)<today?['plain','plPast']:c.capacity-c.reservedCount<=0?['orange','plSeatsFull']:['dark','plOpenStatus'];
  const flash=async(result,ok)=>{setMessage(result.ok?ok:result.message);if(result.ok)setDrawer('');return result.ok;};
  const when=c=>formatDateTime(new Date(c.start),language);
  return <>
    {message&&<Notice role="status">{message}</Notice>}
    <StatGrid><StatCard accent label={t('plIntakes')} value={`${used}`} sub={t('plIntakesNote')}/><StatCard label={t('plWaitingSeat')} value={waiting.length}/><StatCard label={t('plStatTotal')} value={rows.length}/><StatCard label={t('plOpenWeeks')} value={openClasses.length}/></StatGrid>
    <div className="flex flex-wrap gap-2.5"><Button onClick={()=>setDrawer('week')}>{t('plOpenWeeks')}</Button></div>
    <div className="grid gap-5 xl:grid-cols-[340px_1fr] xl:items-start">
      <div className="grid gap-5">
        <Card title={t('plIntakes')}><div className="grid gap-2.5">{classes.length===0?<p className="text-xs text-brand-muted">{t('plNone')}</p>:classes.map(c=>{const [tone,key]=state(c),pct=c.capacity?Math.min(100,c.reservedCount/c.capacity*100):0;return <button key={c.id} type="button" aria-pressed={c.id===selected} onClick={()=>setSelected(c.id)} className={`grid w-full gap-2 rounded-[14px] border p-4 text-left ${c.id===selected?'border-black bg-brand-cream shadow-[inset_0_0_0_1px_#000]':'border-black/10 bg-white'}`}><span className="flex items-center justify-between gap-2"><strong className="text-sm">{when(c)}</strong><StatusChip tone={tone}>{t(key)}</StatusChip></span><span className="flex items-center justify-between text-xs"><strong className="tabular-nums">{t('plSeats',{used:c.reservedCount||0,limit:c.capacity})}</strong><span className="text-brand-muted">{t('plSeatsLeft',{n:c.capacity-(c.reservedCount||0)})}</span></span><span className="h-[7px] overflow-hidden rounded-lg bg-[#efeee7]"><span className="block h-full rounded-lg bg-brand-yellow" style={{width:`${pct}%`}}/></span></button>;})}</div></Card>
        <Card title={t('plWaitingSeat')}>{waiting.length===0?<p className="text-xs text-brand-muted">{t('plNobodyWaiting')}</p>:waiting.map(r=><div key={r.id} className="flex items-center justify-between gap-3 border-b border-black/10 py-3 last:border-0"><Person name={r.name} sub={r.licenceClass}/><Button size="sm" variant="secondary" onClick={()=>{setAssign(a=>({...a,learner:r.id,to:''}));setDrawer('assign');}}>{t('plAssign')}</Button></div>)}<p className="mt-3 text-[11px] text-brand-muted">{t('plWaitingSeatNote')}</p></Card>
      </div>
      <Card title={klass?t('plRoster',{when:when(klass)}):t('plIntakes')} aside={klass&&<div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="secondary" onClick={()=>{setSeats({capacity:String(klass.capacity),status:klass.status});setDrawer('seats');}}>{t('plEditSeats')}</Button>{started&&<Button size="sm" disabled={busy} onClick={async()=>{const entries=Object.entries(attendance).filter(([id,v])=>saved[id]!==v).map(([id,status])=>({id,status}));if(!entries.length)return;const r=await command({action:'attendance',classId:klass.id,entries});setMessage(r.ok?t('plAttendanceSaved'):r.message);if(r.ok)setSaved(attendance);}}>{t('plSaveAttendance')}</Button>}</div>}>
        {klass&&started&&<p className="mb-3 text-xs text-brand-muted" id="attendance-summary">{t('plAttendanceSummary',{p:present,a:absent,n:Math.max(0,all.filter(r=>r.intakeId===selected).length-marked)})}</p>}
        {klass&&!started&&<p className="mb-3 text-xs text-brand-muted">{t('plAttendanceLater')}</p>}
        <TextInput type="search" aria-label={t('plSearch')} placeholder={t('plSearch')} value={search} onChange={e=>setSearch(e.target.value)} className="mb-3 !w-52"/>
        <DataTable rows={roster} empty={<EmptyState title={t('plNoRoster')}/>} columns={[learnerCol(t),started?{key:'att',header:t('plColAttendance'),render:r=><Segmented label={t('plColAttendance')} value={attendance[r.id]||''} onChange={v=>setAttendance(a=>({...a,[r.id]:v}))} options={[{key:'present',label:t('plPresent')},{key:'absent',label:t('plAbsent'),tone:'danger'}]}/>}:{key:'st',header:t('plColStatus'),render:()=><StatusChip tone="dark">{t('plRegPlaced')}</StatusChip>},{key:'a',header:'',align:'right',render:r=><RowActions><Button size="sm" variant="secondary" onClick={()=>{setAssign(a=>({...a,learner:r.id,to:''}));setDrawer('assign');}}>{t('plMove')}</Button></RowActions>}]}/>
      </Card>
    </div>
    <Drawer open={drawer==='assign'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('plAssignTitle')} description={t('plAssignDesc')} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('plCancel')}</Button><Button disabled={busy||!assign.to||!left||!assign.evidence.trim()} onClick={async()=>{await flash(await command({action:'move',id:assign.learner,classId:assign.to,reasonCode:assign.reason,evidenceRef:assign.evidence.trim()}),t('plRecorded'));}}>{t('plConfirmMove')}</Button></>}>
      <Field label={t('plColLearner')}><Select value={assign.learner} onChange={e=>setAssign(a=>({...a,learner:e.target.value}))}><option value=""/>{all.filter(r=>['registered','kpp01_theory'].includes(r.stage)&&r.registrationVerified&&r.firstStagePaid).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
      <ReadOnlyField label={t('plFrom')} value={(()=>{const r=all.find(x=>x.id===assign.learner),c=classes.find(x=>x.id===r?.intakeId);return c?when(c):t('plNotPlaced');})()}/>
      <Field label={t('plTo')}><Select value={assign.to} onChange={e=>setAssign(a=>({...a,to:e.target.value}))}><option value=""/>{openClasses.map(c=><option key={c.id} value={c.id}>{when(c)} · {t('plSeatsLeft',{n:c.capacity-c.reservedCount})}</option>)}</Select></Field>
      {assign.to&&<Notice tone={left?'info':'error'}>{left?t('plSeatCheck',{n:left}):t('plSeatFull')}</Notice>}
      <Field label={t('plReasonLabel')}><Select value={assign.reason} onChange={e=>setAssign(a=>({...a,reason:e.target.value}))}>{REASONS.map(r=><option key={r} value={r}>{t('rsn_'+r)}</option>)}</Select></Field>
      <Field label={t('plEvidence')} hint={t('plEvidenceHint')}><TextInput value={assign.evidence} maxLength={128} onChange={e=>setAssign(a=>({...a,evidence:e.target.value}))}/></Field>
      {message&&drawer==='assign'&&<Notice tone="error">{message}</Notice>}
    </Drawer>
    <Drawer open={drawer==='week'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('plWeekTitle')} description={t('plWeekDesc')} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('plCancel')}</Button><Button disabled={busy||!week.from||!week.capacity} onClick={async()=>{const r=await generate(auth,{from:week.from,weeks:Number(week.weeks),capacity:Number(week.capacity)},t);setMessage(r.message);if(r.ok){setDrawer('');await load();}}}>{t('plWeekOpen')}</Button></>}>
      <Field label={t('plWeekStart')}><TextInput type="date" value={week.from} onChange={e=>setWeek(w=>({...w,from:e.target.value}))}/></Field>
      <Field label={t('plWeekCount')}><TextInput type="number" min={1} max={12} value={week.weeks} onChange={e=>setWeek(w=>({...w,weeks:e.target.value}))}/></Field>
      <Field label={t('plWeekCapacity')} hint={t('plWeekCapacityHint')}><TextInput type="number" min={1} max={500} value={week.capacity} onChange={e=>setWeek(w=>({...w,capacity:e.target.value}))}/></Field>
    </Drawer>
    <Drawer open={drawer==='seats'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('plSeatsTitle')} description={klass?when(klass):''} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('plCancel')}</Button><Button disabled={busy} onClick={async()=>{const r=await updateSeats(auth,klass,Number(seats.capacity),seats.status,t);setMessage(r.message);if(r.ok){setDrawer('');await load();}}}>{t('plSeatsSave')}</Button></>}>
      <Field label={t('plSeatsLimit')}><TextInput type="number" min={1} max={500} value={seats.capacity} onChange={e=>setSeats(s=>({...s,capacity:e.target.value}))}/></Field>
      <Field label={t('plSeatsStatus')}><Select value={seats.status} onChange={e=>setSeats(s=>({...s,status:e.target.value}))}><option value="open">{t('plSeatsOpen')}</option><option value="closed">{t('plSeatsClose')}</option></Select></Field>
    </Drawer>
  </>;
}
async function generate(auth,data,t){try{const r=await auth.callApi('/api/portal/setup',{body:{kind:'classes',data},idempotencyKey:crypto.randomUUID()});return {ok:true,message:t('suCreated',{created:r.created,existing:r.existing})};}catch(e){const k='plErr_'+e.message,x=t(k);return {ok:false,message:x===t('error')?t('plRefused'):x};}}
async function updateSeats(auth,klass,capacity,status,t){try{await auth.callApi('/api/portal/setup',{body:{kind:'classUpdate',data:{id:klass.id,revision:klass.revision,capacity,status}}});return {ok:true,message:t('plRecorded')};}catch(e){const k='plErr_'+e.message,x=t(k);return {ok:false,message:x===t('error')?t('suClassError'):x};}}

// ---------- Result stages: computer test, JPJ test, retake ----------
function ResultView({rows,all,busy,command,t,language,stage,search,setSearch}){
  const [open,setOpen]=useState(null),[form,setForm]=useState({}),[message,setMessage]=useState('');
  const kindOf=r=>r.stage==='retake'?r.retake?.of:r.stage;
  const needsScore=r=>kindOf(r)==='kpp01_computer';
  const total=Number(form.total||50),score=form.score===''||form.score===undefined?null:Number(form.score);
  const computed=score===null?t('plEnterScore'):score>total?`0–${total}`:computerTestPassed(score,total)?t('plPass'):t('plFail');
  const result=open&&needsScore(open)?(score!==null&&score<=total?(computerTestPassed(score,total)?'passed':'failed'):''):form.result;
  const start=r=>{setOpen(r);setForm({date:'',total:'50',score:'',result:'',failReason:'below_pass_mark',next:'',evidence:''});setMessage('');};
  const done=rows.filter(r=>r.lastTest?.stage===kindOf(r)&&r.lastTest.result==='passed').length;
  const columns=[learnerCol(t),
    ...(stage==='retake'?[{key:'of',header:t('plRetakeOf'),render:r=>r.retake?.of?t('stage_'+r.retake.of):'—'},{key:'reason',header:t('plColReason'),render:r=>r.retake?.reason?t('fr_'+r.retake.reason):'—'},{key:'next',header:t('plColNext'),render:r=>r.retake?.nextAttemptOn?formatDate(r.retake.nextAttemptOn,language):'—'}]:[{key:'last',header:t('plColResult'),render:r=>r.lastTest?.stage===r.stage?<StatusChip tone={r.lastTest.result==='passed'?'dark':'red'}>{t(r.lastTest.result==='passed'?'plResultPassed':'plResultFailed')}</StatusChip>:<span className="text-brand-muted">{t('plResultNone')}</span>},{key:'score',header:t('plColScore'),render:r=>r.lastTest?.score!==undefined&&r.lastTest.stage===r.stage?`${r.lastTest.score} / ${r.lastTest.total}`:'—'}]),
    {key:'a',header:'',align:'right',render:r=><RowActions><Button size="sm" onClick={()=>start(r)}>{t('plRecordResult')}</Button></RowActions>}];
  const body=<>
    {stage==='retake'&&<Notice>{t('plRetakeIntro')}</Notice>}
    <StatGrid><StatCard accent label={t('plStatNeeding')} value={rows.length}/><StatCard label={t('plStatPassed')} value={done}/></StatGrid>
    <div className="grid gap-5 xl:grid-cols-[1fr_330px] xl:items-start">
      <LearnerTable t={t} rows={rows} columns={columns} search={search} setSearch={setSearch}/>
      <div className="grid gap-5"><Card title={t('plPassMarks')}><div className="grid grid-cols-[1fr_auto] gap-2.5 text-xs"><span>{t('plTestCar')}</span><strong>{COMPUTER_TESTS[50].pass} / 50</strong><span>{t('plTestCombined')}</span><strong>{COMPUTER_TESTS[70].pass} / 70</strong></div><p className="mt-3 text-[11px] text-brand-muted">{t('plPassMarksNote')}</p></Card>
        <Card title={t('plMovingOn')}><ul className="grid gap-1.5 text-xs"><li>{t('plRuleComputerPass')}</li><li>{t('plRuleFail')}</li><li>{t('plRuleEvidence')}</li></ul></Card></div>
    </div>
    <Drawer open={!!open} onClose={()=>setOpen(null)} closeLabel={t('close')} title={t('plResultTitle')} description={t('plResultDesc')} footer={<><Button variant="secondary" onClick={()=>setOpen(null)}>{t('plCancel')}</Button><Button disabled={busy||!result||!form.date||!form.evidence?.trim()} onClick={async()=>{
      const details={...(needsScore(open)?{score:Number(form.score),total}:{}),...(result==='failed'?{failReason:form.failReason,...(form.next?{nextAttemptOn:form.next}:{})}:{})};
      const r=await command({action:'milestone',id:open.id,revision:open.revision,result,occurredOn:form.date,evidenceRef:form.evidence.trim(),...(Object.keys(details).length?{details}:{})});
      if(r.ok){setOpen(null);setMessage(t('plRecorded'));}else setMessage(r.message);}}>{t('plSaveRecord')}</Button></>}>
      {open&&<><ReadOnlyField label={t('plColLearner')} value={open.name}/>
        <div className="grid gap-4 sm:grid-cols-2"><Field label={t('plTestDate')}><TextInput type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/></Field>
          {needsScore(open)?<><Field label={t('plTestType')}><Select value={form.total} onChange={e=>setForm(f=>({...f,total:e.target.value}))}><option value="50">{t('plTestCar')}</option><option value="70">{t('plTestCombined')}</option></Select></Field><Field label={t('plScore')}><TextInput type="number" min={0} max={70} inputMode="numeric" value={form.score} onChange={e=>setForm(f=>({...f,score:e.target.value}))}/></Field><ReadOnlyField label={t('plResultCalc')} value={computed}/></>
            :<Field label={t('plColResult')}><Select value={form.result} onChange={e=>setForm(f=>({...f,result:e.target.value}))}><option value=""/><option value="passed">{t('plResultPassed')}</option><option value="failed">{t('plResultFailed')}</option></Select></Field>}</div>
        {result==='failed'&&<><Notice tone="error">{t('plFail')}</Notice><div className="grid gap-4 sm:grid-cols-2"><Field label={t('plFailReason')}><Select value={form.failReason} onChange={e=>setForm(f=>({...f,failReason:e.target.value}))}>{FAIL_REASONS.map(x=><option key={x} value={x}>{t('fr_'+x)}</option>)}</Select></Field><Field label={t('plNextAttempt')}><TextInput type="date" value={form.next} onChange={e=>setForm(f=>({...f,next:e.target.value}))}/></Field></div></>}
        <Field label={t('plEvidence')} hint={t('plEvidenceHint')}><TextInput value={form.evidence} maxLength={128} onChange={e=>setForm(f=>({...f,evidence:e.target.value}))}/></Field>
        {message&&<Notice tone="error">{message}</Notice>}</>}
    </Drawer>
  </>;
  return <>{message&&!open&&<Notice role="status">{message}</Notice>}{body}</>;
}

// ---------- LDL ----------
function AdvanceDrawer({open,onClose,row,stage,busy,command,t,below,minimum,onDone}){
  const [f,setF]=useState({date:'',evidence:'',confirm:false}),[message,setMessage]=useState('');
  const next=PIPELINE_STAGES[PIPELINE_STAGES.findIndex(s=>s[0]===stage)+1]?.[0];
  useEffect(()=>{if(open){setF({date:'',evidence:'',confirm:false});setMessage('');}},[open]);
  return <Drawer open={open} onClose={onClose} closeLabel={t('close')} title={t('plAdvanceTitle',{stage:next?t('stage_'+next):''})} description={t('plAdvanceDesc')} footer={<><Button variant="secondary" onClick={onClose}>{t('plCancel')}</Button><Button disabled={busy||!f.date||!f.evidence.trim()||(below&&!f.confirm)} onClick={async()=>{const r=await command({action:'milestone',id:row.id,revision:row.revision,result:'passed',occurredOn:f.date,evidenceRef:f.evidence.trim(),...(below?{details:{confirmBelowMinimum:true}}:{})});if(r.ok){onClose();onDone(t('plRecorded'));}else setMessage(r.message);}}>{t('plSaveRecord')}</Button></>}>
    {row&&<><ReadOnlyField label={t('plColLearner')} value={row.name}/>
      <Field label={t('plOccurred')}><TextInput type="date" value={f.date} onChange={e=>setF(x=>({...x,date:e.target.value}))}/></Field>
      <Field label={t('plEvidence')} hint={t('plEvidenceHint')}><TextInput value={f.evidence} maxLength={128} onChange={e=>setF(x=>({...x,evidence:e.target.value}))}/></Field>
      {below&&<Checkbox label={t('plConfirmBelow')} checked={f.confirm} onChange={e=>setF(x=>({...x,confirm:e.target.checked}))}/>}
      {message&&<Notice tone="error">{message}</Notice>}</>}
  </Drawer>;
}
function LdlView({rows,busy,command,t,language,stage,search,setSearch,today:todayKey}){
  const [open,setOpen]=useState(null),[move,setMove]=useState(null),[f,setF]=useState({number:'',issuedOn:''}),[message,setMessage]=useState('');
  const chip=r=>{const s=r.ldl?ldlStatus(r.ldl.expiresOn):'missing';return <StatusChip tone={s==='valid'?'dark':s==='expiring'?'orange':s==='expired'?'red':'plain'}>{t({valid:'plLdlValid',expiring:'plLdlExpiring',expired:'plLdlExpired',missing:'plLdlMissing'}[s])}</StatusChip>;};
  return <>
    <Notice>{t('plLdlIntro')}</Notice>{message&&<Notice role="status">{message}</Notice>}
    <StatGrid><StatCard accent label={t('plStatTotal')} value={rows.length}/><StatCard label={t('plStatWithLdl')} value={rows.filter(r=>r.ldl).length}/></StatGrid>
    <LearnerTable t={t} rows={rows} search={search} setSearch={setSearch} columns={[learnerCol(t),{key:'ldl',header:t('plColLdl'),render:r=>r.ldl?<><strong>{r.ldl.number}</strong><small className="block text-[10px] text-brand-muted">{formatDate(r.ldl.issuedOn,language)}</small></>:'—'},{key:'exp',header:t('plColExpiry'),render:r=>r.ldl?formatDate(r.ldl.expiresOn,language):'—'},{key:'st',header:t('plColStatus'),render:chip},{key:'a',header:'',align:'right',render:r=><RowActions><Button size="sm" variant={r.ldl?'secondary':'primary'} onClick={()=>{setOpen(r);setF({number:'',issuedOn:''});}}>{t('plLdlRecord')}</Button>{r.ldl&&<Button size="sm" onClick={()=>setMove(r)}>{t('plAdvanceTo',{stage:t('stage_kpp02')})}</Button>}</RowActions>}]}/>
    <Drawer open={!!open} onClose={()=>setOpen(null)} closeLabel={t('close')} title={t('plLdlTitle')} description={t('plLdlDesc')} footer={<><Button variant="secondary" onClick={()=>setOpen(null)}>{t('plCancel')}</Button><Button disabled={busy||!f.number.trim()||!f.issuedOn||f.issuedOn>todayKey} onClick={async()=>{const r=await command({action:'ldl',id:open.id,revision:open.revision,number:f.number.trim(),issuedOn:f.issuedOn});if(r.ok){setOpen(null);setMessage(t('plLdlSaved'));}else setMessage(r.message);}}>{t('plSaveRecord')}</Button></>}>
      {open&&<><ReadOnlyField label={t('plColLearner')} value={open.name}/><Field label={t('plLdlNumber')}><TextInput value={f.number} maxLength={30} onChange={e=>setF(x=>({...x,number:e.target.value}))}/></Field><Field label={t('plLdlIssued')}><TextInput type="date" max={todayKey} value={f.issuedOn} onChange={e=>setF(x=>({...x,issuedOn:e.target.value}))}/></Field><ReadOnlyField label={t('plLdlExpiry')} value={f.issuedOn?formatDate(ldlExpiry(f.issuedOn),language):'—'}/></>}
    </Drawer>
    <AdvanceDrawer open={!!move} onClose={()=>setMove(null)} row={move} stage={stage} busy={busy} command={command} t={t} onDone={setMessage}/>
  </>;
}

// ---------- Practical hours: KPP02, KPP03, pre-test ----------
function HoursView({rows,busy,command,t,stage,search,setSearch,today:todayKey}){
  const [open,setOpen]=useState(null),[pass,setPass]=useState(null),[f,setF]=useState({minutes:'60',date:'',evidence:''}),[message,setMessage]=useState('');
  const need=r=>minimumMinutes(stage,r.licenceClass),logged=r=>r.hours[stage]||0;
  const met=rows.filter(r=>logged(r)>=need(r)).length;
  return <>
    <Notice>{t('plHoursNote')}</Notice>{message&&<Notice role="status">{message}</Notice>}
    <StatGrid><StatCard accent label={t('plStatTotal')} value={rows.length}/><StatCard label={t('plStatMet')} value={met}/><StatCard label={t('plStatBelow')} value={rows.length-met}/></StatGrid>
    <LearnerTable t={t} rows={rows} search={search} setSearch={setSearch} columns={[learnerCol(t),{key:'h',header:t('plColHours'),render:r=><span className="tabular-nums">{t('plHoursOf',{logged:hoursLabel(logged(r)),need:hoursLabel(need(r))})}</span>},{key:'st',header:t('plColStatus'),render:r=><StatusChip tone={logged(r)>=need(r)?'dark':'orange'}>{t(logged(r)>=need(r)?'plMetMinimum':'plBelowMinimum')}</StatusChip>},{key:'a',header:'',align:'right',render:r=><RowActions><Button size="sm" variant="secondary" onClick={()=>{setOpen(r);setF({minutes:'60',date:'',evidence:''});}}>{t('plHoursLog')}</Button><Button size="sm" onClick={()=>setPass(r)}>{t('plMarkPassed')}</Button></RowActions>}]}/>
    <Drawer open={!!open} onClose={()=>setOpen(null)} closeLabel={t('close')} title={t('plHoursTitle')} description={t('plHoursDesc')} footer={<><Button variant="secondary" onClick={()=>setOpen(null)}>{t('plCancel')}</Button><Button disabled={busy||!f.date||!f.evidence.trim()||Number(f.minutes)<15||Number(f.minutes)>480} onClick={async()=>{const r=await command({action:'hours',id:open.id,revision:open.revision,minutes:Number(f.minutes),occurredOn:f.date,evidenceRef:f.evidence.trim()});if(r.ok){setOpen(null);setMessage(t('plRecorded'));}else setMessage(r.message);}}>{t('plSaveRecord')}</Button></>}>
      {open&&<><ReadOnlyField label={t('plColLearner')} value={open.name}/><div className="grid gap-4 sm:grid-cols-2"><Field label={t('plMinutes')}><TextInput type="number" min={15} max={480} step={15} value={f.minutes} onChange={e=>setF(x=>({...x,minutes:e.target.value}))}/></Field><Field label={t('plOccurred')}><TextInput type="date" max={todayKey} value={f.date} onChange={e=>setF(x=>({...x,date:e.target.value}))}/></Field></div><Field label={t('plEvidence')} hint={t('plEvidenceHint')}><TextInput value={f.evidence} maxLength={128} onChange={e=>setF(x=>({...x,evidence:e.target.value}))}/></Field></>}
    </Drawer>
    <AdvanceDrawer open={!!pass} onClose={()=>setPass(null)} row={pass} stage={stage} busy={busy} command={command} t={t} below={pass?logged(pass)<need(pass):false} onDone={setMessage}/>
  </>;
}

// ---------- PDL ----------
function PdlView({rows,t,search,setSearch}){
  return <><Notice>{t('plPdlIntro')}</Notice><StatGrid><StatCard accent label={t('plPdlDone')} value={rows.length}/></StatGrid>
    <LearnerTable t={t} rows={rows} search={search} setSearch={setSearch} columns={[learnerCol(t),{key:'st',header:t('plColStatus'),render:()=><StatusChip tone="dark">{t('plPdlDone')}</StatusChip>}]}/></>;
}
