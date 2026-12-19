'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import {formatRinggit} from '@/lib/app/pricing';
import {formatDateTime} from '@/lib/portal/format';
import {Button,Card,DataTable,Drawer,EmptyState,ErrorState,Field,Notice,PageHeader,PillTabs,Person,ReadOnlyField,RowActions,Select,StatCard,StatGrid,StatusChip,TextInput} from './ui';

const METHODS=['cash','bank_transfer','card'],REVERSAL_REASONS=['duplicate_payment','incorrect_amount','refund_approved'];
const TONES={paid:'dark',payable:'yellow',notDue:'plain',policy:'orange',registration:'orange',reversed:'reversed'};
// Stage state comes only from recorded facts: no due dates are invented (Metro has not confirmed any).
export function stageStates(row){
  const reversed=new Set(row.entries.filter(e=>e.kind==='reversed').map(e=>e.stageId));
  let earlierPaid=true;
  return row.stages.map(stage=>{
    const paid=stage.receivedSen>=stage.amountSen&&stage.amountSen>0;
    const state=paid?'paid':!row.registrationVerified?'registration':earlierPaid?'payable':!stage.trigger?'policy':'notDue';
    earlierPaid=earlierPaid&&paid;
    return {...stage,state,wasReversed:!paid&&reversed.has(stage.id)};
  });
}
export const rowSummary=row=>{const stages=stageStates(row),total=row.stages.reduce((n,s)=>n+s.amountSen,0),received=row.stages.reduce((n,s)=>n+s.receivedSen,0);return {stages,total,received,balance:total-received,payable:stages.find(s=>s.state==='payable')||null};};

export default function PaymentsWorkspace(){
  const auth=useStaff(),{t,language}=useStaffCopy();
  const [stat,setStat]=useState(null);
  const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[tab,setTab]=useState('all'),[search,setSearch]=useState(''),[licence,setLicence]=useState('all');
  const [pay,setPay]=useState(null),[ledger,setLedger]=useState(null),[form,setForm]=useState({method:'cash',reference:''}),[reverse,setReverse]=useState(null),[reason,setReason]=useState('duplicate_payment'),keys=useRef({});
  const admin=auth.member?.role==='schoolAdmin';
  async function load(after=null){setFailed(false);try{const result=await auth.callApi('/api/portal/payments'+(after?'?cursor='+after:''),{method:'GET'});if(!result.summary)throw new Error('paymentSummaryMissing');setStat(result.summary);setRows(old=>after?[...old,...result.rows]:result.rows);setCursor(result.nextCursor);setLoaded(true);}catch{setFailed(true);}}
  useEffect(()=>{setRows([]);setStat(null);setLoaded(false);if(admin)load();},[admin,auth.member?.schoolId]);
  // The Today card links here with ?tab=payable.
  useEffect(()=>{const tab=new URLSearchParams(window.location.search).get('tab');if(['payable','policy','registration','settled'].includes(tab))setTab(tab);},[]);
  async function act(row,stage,entry){
    const body=entry?{id:row.id,stageId:stage.id,action:'reverse',sourceEntryId:entry.id,reasonCode:reason}:{id:row.id,stageId:stage.id,action:'record',amountSen:stage.amountSen,method:form.method,reference:form.reference.trim()};
    const signature=JSON.stringify(body);keys.current[signature]||=crypto.randomUUID();setBusy(true);
    try{await auth.callApi('/api/portal/payments',{body,idempotencyKey:keys.current[signature]});delete keys.current[signature];setMessage(t(entry?'payReversed':'payRecorded'));setPay(null);setReverse(null);setForm({method:'cash',reference:''});await load();return true;}
    catch{setMessage(t('payRefused'));return false;}finally{setBusy(false);}
  }
  const data=useMemo(()=>rows.map(r=>({...r,...rowSummary(r)})),[rows]);
  const filters={all:()=>true,payable:r=>!!r.payable,policy:r=>r.stages.some(s=>s.state==='policy'),registration:r=>r.stages.some(s=>s.state==='registration'),settled:r=>r.balance<=0&&r.total>0};
  const shown=data.filter(filters[tab]).filter(r=>licence==='all'||r.licenceClass===licence).filter(r=>!search.trim()||r.name.toLowerCase().includes(search.trim().toLowerCase()));
  if(!admin)return <p role="alert">{t('schoolAdminRequired')}</p>;
  const tabs=Object.keys(filters).map(key=>({key,label:t('payTab_'+key),count:stat?.counts[key]??0}));
  const openPay=row=>{const s=row.payable;setPay({row,stage:s});setForm({method:'cash',reference:''});};
  const stageCell=(row,i)=>{const s=row.stages[i];if(!s)return <span className="text-brand-muted">—</span>;const state=s.wasReversed?'reversed':s.state;return <><StatusChip tone={TONES[state]}>{t('payState_'+state)}</StatusChip><small className="mt-1 block tabular-nums text-[10px] text-brand-muted">{formatRinggit(s.amountSen)}</small></>;};
  const maxStages=Math.max(2,...data.map(r=>r.stages.length));
  const columns=[
    {key:'name',header:t('payColLearner'),render:r=><Person name={r.name} sub={r.licenceClass}/>},
    {key:'total',header:t('payColPackage'),render:r=><span className="tabular-nums">{formatRinggit(r.total)}</span>},
    ...Array.from({length:maxStages},(_,i)=>({key:'s'+i,header:t('payColStage',{n:i+1}),render:r=>stageCell(r,i)})),
    {key:'balance',header:t('payColBalance'),render:r=><strong className="tabular-nums">{formatRinggit(r.balance)}</strong>},
    {key:'a',header:'',align:'right',render:r=><RowActions>{r.payable&&<Button size="sm" onClick={()=>openPay(r)}>{t('payRecord')}</Button>}<Button size="sm" variant="secondary" onClick={()=>setLedger(r)}>{t('payLedger')}</Button></RowActions>},
  ];
  const ledgerRow=ledger&&data.find(r=>r.id===ledger.id);
  const reversedIds=new Set((ledgerRow?.entries||[]).filter(e=>e.kind==='reversed').map(e=>e.sourceEntryId));
  const stageNo=(row,id)=>row.stages.findIndex(s=>s.id===id)+1;
  const when=iso=>iso?formatDateTime(new Date(iso),language):'—';
  return <section className="grid gap-5">
    <PageHeader eyebrow={t('payEyebrow')} title={t('payTitle')} description={t('payDesc')} actions={<Button disabled={!data.some(r=>r.payable)} onClick={()=>{const r=data.find(x=>x.payable);if(r)openPay(r);}}>{t('payRecord')}</Button>}/>
    {failed&&<ErrorState title={t('payLoadError')} body={t('payLoadErrorBody')} retryLabel={t('retry')} onRetry={()=>load()}/>}
    {message&&<Notice role="status">{message}</Notice>}
    {!loaded&&!failed&&<p role="status" className="text-xs">{t('loading')}</p>}
    {loaded&&<>
      <StatGrid>
        <StatCard accent label={t('payCollected')} value={formatRinggit(stat.collected)} sub={t('payThisMonth',{amount:formatRinggit(Math.max(0,stat.thisMonth))})}/>
        <StatCard label={t('payOutstanding')} value={formatRinggit(stat.outstanding)} sub={t('payOutstandingSub',{n:stat.withBalance})}/>
        <StatCard label={t('payPayable')} value={formatRinggit(stat.payable)} sub={t('payPayableSub',{n:stat.payableN})}/>
        <StatCard label={t('payPolicy')} value={formatRinggit(stat.policy)} sub={t('payPolicySub',{n:stat.policyN})}/>
      </StatGrid>
      <p className="-mt-2 text-[11px] text-brand-muted">{t('payDueDates')}</p>
      <Card>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><PillTabs label={t('payTitle')} tabs={tabs} value={tab} onChange={setTab} className="!mb-0"/><div className="flex flex-wrap items-center gap-2.5"><TextInput type="search" aria-label={t('search')} placeholder={t('search')} className="!w-48" value={search} onChange={e=>setSearch(e.target.value)}/><Select aria-label={t('payClass')} className="!w-36" value={licence} onChange={e=>setLicence(e.target.value)}><option value="all">{t('payClass')}: {t('all')}</option>{['D','DA','B2','BFULL'].map(c=><option key={c} value={c}>{c}</option>)}</Select></div></div>
        <DataTable columns={columns} rows={shown} empty={<EmptyState title={t('payNone')}/>}/>
        {cursor&&<div className="mt-4"><Button variant="secondary" onClick={()=>load(cursor)}>{t('payLoadMore')}</Button></div>}
      </Card>
    </>}
    <Drawer open={!!pay} onClose={()=>setPay(null)} closeLabel={t('close')} title={t('payDrawerTitle')} description={t('payDrawerDesc')} footer={<><Button variant="secondary" onClick={()=>setPay(null)}>{t('cancel')}</Button><Button disabled={busy||!pay?.stage||!pay?.row.registrationVerified||!form.reference.trim()} onClick={()=>act(pay.row,pay.stage)}>{t('payRecord')}</Button></>}>
      {pay&&<><ReadOnlyField label={t('payColLearner')} value={`${pay.row.name} · ${pay.row.licenceClass}`}/>
        <Field label={t('payStage')}><Select value={pay.stage?.id||''} onChange={e=>setPay(p=>({...p,stage:p.row.payable&&p.row.payable.id===e.target.value?p.row.payable:null}))}>{pay.stage?<option value={pay.stage.id}>{t('payColStage',{n:stageNo(pay.row,pay.stage.id)})}</option>:<option value="">{t('payNoPayable')}</option>}</Select></Field>
        <div className="rounded-xl border border-dashed border-[#b9b39a] bg-brand-cream p-4"><p className="text-xs text-brand-muted">{t('payExact')}</p><input aria-label={t('payExact')} readOnly value={pay.stage?`${formatRinggit(pay.stage.amountSen)}.00`:''} className="w-full border-0 bg-transparent p-0 font-display text-3xl font-extrabold tabular-nums"/><p className="mt-1.5 text-[11px] text-brand-muted">🔒 {t('payExactNote')}</p></div>
        {!pay.row.registrationVerified&&<Notice tone="error">{t('payRegistrationNeeded')}</Notice>}
        <Field label={t('payMethod')}><Select value={form.method} onChange={e=>setForm(f=>({...f,method:e.target.value}))}>{METHODS.map(m=><option key={m} value={m}>{t('payMethod_'+m)}</option>)}</Select></Field>
        <Field label={t('payReference')} hint={t('payReferenceHint')}><TextInput value={form.reference} maxLength={120} onChange={e=>setForm(f=>({...f,reference:e.target.value}))}/></Field></>}
    </Drawer>
    <Drawer open={!!ledgerRow} onClose={()=>{setLedger(null);setReverse(null);}} closeLabel={t('close')} title={t('payLedgerTitle',{name:ledgerRow?.name||''})} description={t('payLedgerDesc')} footer={<Button variant="secondary" onClick={()=>{setLedger(null);setReverse(null);}}>{t('close')}</Button>}>
      {ledgerRow&&<>
        {ledgerRow.entries.length===0?<p className="text-xs text-brand-muted">{t('payNoEntries')}</p>:<ul className="grid gap-3">{ledgerRow.entries.map(e=>{const isReversal=e.kind==='reversed',void_=!isReversal&&reversedIds.has(e.id),stage=ledgerRow.stages.find(s=>s.id===e.stageId);return <li key={e.id} className={`grid gap-2 rounded-xl border p-3.5 text-xs ${isReversal?'border-[#d9b0a7] bg-[#fff1ed]':'border-black/10'} ${void_?'opacity-60':''}`}>
          <div className="flex items-center justify-between gap-3"><strong>{t(isReversal?'payEntryReversal':'payEntryPayment',{n:stageNo(ledgerRow,e.stageId)})}</strong><span className={`text-sm font-extrabold tabular-nums ${isReversal?'text-[#9d3325]':''}`}>{isReversal?'−':''}{formatRinggit(e.amountSen)}</span></div>
          <div className="flex flex-wrap items-center gap-2">{void_&&<StatusChip tone="reversed">{t('payEntryReversed')}</StatusChip>}{!isReversal&&!void_&&<StatusChip tone="dark">{t('payState_paid')}</StatusChip>}<span className="text-brand-muted">{when(e.recordedAt)}{e.method?` · ${t('payMethod_'+e.method)}`:''}{e.reference?` · ${t('payReceipt',{ref:e.reference})}`:''}</span></div>
          {isReversal&&<p className="text-[11px]">{t('payRsn_'+e.reasonCode)} · {t('payEntryReversalNote',{when:when(ledgerRow.entries.find(x=>x.id===e.sourceEntryId)?.recordedAt)})}</p>}
          {!isReversal&&!void_&&stage&&stage.receivedSen===e.amountSen&&<div><Button size="sm" variant="danger" onClick={()=>setReverse(e)}>{t('payReverse')}</Button></div>}
        </li>;})}</ul>}
        {reverse&&<Card title={t('payReverseTitle')}><Field label={t('payReverseReason')}><Select value={reason} onChange={e=>setReason(e.target.value)}>{REVERSAL_REASONS.map(r=><option key={r} value={r}>{t('payRsn_'+r)}</option>)}</Select></Field><div className="mt-4 flex flex-wrap gap-2.5"><Button size="sm" variant="secondary" onClick={()=>setReverse(null)}>{t('cancel')}</Button><Button size="sm" variant="dangerSolid" disabled={busy} onClick={()=>act(ledgerRow,ledgerRow.stages.find(s=>s.id===reverse.stageId),reverse)}>{t('payReverseConfirm')}</Button></div></Card>}
        <div className="grid grid-cols-[1fr_auto] gap-3 text-xs"><span>{t('payNet')}</span><strong className="tabular-nums">{formatRinggit(ledgerRow.received)}</strong><span>{t('payTotal')}</span><strong className="tabular-nums">{formatRinggit(ledgerRow.total)}</strong><span>{t('payBalance')}</span><strong className="tabular-nums">{formatRinggit(ledgerRow.balance)}</strong></div>
      </>}
    </Drawer>
  </section>;
}
