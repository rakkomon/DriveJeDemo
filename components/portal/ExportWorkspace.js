'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useStaff,useStaffCopy} from '@/lib/portal/StaffContext';
import {formatDate} from '@/lib/portal/format';
import {STANDARD_FIELDS,isSensitiveField} from '@/lib/app/exportStandard';
import {Button,Card,Checkbox,DataTable,Drawer,EmptyState,ErrorState,Field,LinkButton,Notice,PageHeader,PillTabs,Person,RowActions,Select,StatusChip,Textarea,TextInput} from './ui';

const key=id=>id.replaceAll('-','_');
const STATE_TONES={ready:'dark',needs_fixing:'red',changed:'blue',exported:'plain'};
const REASONS=['vendor_import','jpj_submission','other'];
// Transform presets a reviewer can pick for a suggested column. A suggested value map is kept as suggested.
const PRESETS={none:{type:'none'},upper:{type:'upper'},title:{type:'title'},text:{type:'text'},ic_dashes:{type:'ic',dashes:true},ic_plain:{type:'ic',dashes:false},phone_local:{type:'phone',style:'local'},phone_e164:{type:'phone',style:'e164'},phone_e164spaced:{type:'phone',style:'e164spaced'},date_ddmmyyyy:{type:'date',format:'DD/MM/YYYY'},date_yyyymmdd:{type:'date',format:'YYYY-MM-DD'},date_mmddyyyy:{type:'date',format:'MM/DD/YYYY'},date_dd_mm_yyyy:{type:'date',format:'DD-MM-YYYY'}};
export const presetKeyOf=tf=>tf.type==='map'?'map':Object.entries(PRESETS).find(([,p])=>JSON.stringify(p)===JSON.stringify(tf))?.[0]||'none';
export function parsePastedRows(text){
  const lines=text.split(/\r?\n/).filter(l=>l.trim());if(!lines.length)return {headers:[],examples:[]};
  const cells=l=>(l.includes('\t')?l.split('\t'):l.split(',')).map(c=>c.trim());
  return {headers:cells(lines[0]),examples:lines.slice(1,4).map(cells)};
}
const confidenceBand=c=>c>=.9?'high':c>=.7?'medium':c>0?'low':'none';
// Short label for a column's transform, shown above the preview so nothing about the output is a surprise.
export function transformLabel(t,tf={type:'none'}){
  switch(tf.type){
    case 'date':return tf.format;
    case 'upper':return t('exTf_upper');case 'title':return t('exTf_title');case 'text':return t('exTf_text');
    case 'ic':return t(tf.dashes?'exTf_icDashes':'exTf_icPlain');
    case 'phone':return t('exTf_phone',{style:tf.style==='local'?'01x':tf.style==='e164'?'+60…':'+60 12-…'});
    case 'map':return `${t('exTf_map')}: ${Object.entries(tf.map).slice(0,2).map(([a,b])=>`${a} → ${b}`).join(', ')}`;
    default:return t('exTf_none');
  }
}
export default function ExportWorkspace(){
  const auth=useStaff(),{t,language}=useStaffCopy();
  const [data,setData]=useState(null),[history,setHistory]=useState([]),[failed,setFailed]=useState(false),[tab,setTab]=useState('all'),[selected,setSelected]=useState([]),[picked,setPicked]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const [sample,setSample]=useState({text:'',suggestions:null,examples:[],reviewed:false,name:'',provider:'',error:''}),[sensitive,setSensitive]=useState(null),[drawer,setDrawer]=useState(''),[reason,setReason]=useState('vendor_import'),[batch,setBatch]=useState(null),[reference,setReference]=useState(''),[acked,setAcked]=useState([]),[headersText,setHeadersText]=useState(''),[headerResult,setHeaderResult]=useState(null),keys=useRef({});
  const admin=auth.member?.role==='schoolAdmin';
  const load=useCallback(async(cursor=null)=>{setFailed(false);try{const result=await auth.callApi('/api/portal/exports'+(cursor?'?cursor='+cursor:''),{method:'GET'});setData(result);setSelected([]);setPicked(p=>p||result.mapping?.profileId||'');auth.callApi('/api/portal/exports?history=1',{method:'GET'}).then(h=>setHistory(h.batches)).catch(()=>{});}catch{setFailed(true);}},[auth.callApi,auth.member?.schoolId]);
  useEffect(()=>{setData(null);setBatch(null);setSensitive(null);if(admin)load();},[admin,auth.member?.schoolId]);
  async function perform(fn){setBusy(true);setMessage('');setError('');try{await fn();}catch(e){const text=t('exErr_'+e.message);setError(text===t('error')?t('exRefused'):text);}finally{setBusy(false);}}
  const mapping=data?.mapping,profiles=data?.profiles||[];
  const current=profiles.find(p=>p.id===mapping?.profileId);
  const rows=data?.rows||[];
  const counts=useMemo(()=>Object.fromEntries(['ready','needs_fixing','changed','exported'].map(s=>[s,rows.filter(r=>r.state===s).length])),[rows]);
  const shown=rows.filter(r=>tab==='all'||r.state===tab);
  const columns=useMemo(()=>(mapping?.version?(mapping.columns||[]):[]).filter(c=>!isSensitiveField(c.field)),[mapping]);
  const previewRows=rows.filter(r=>selected.includes(r.id)).concat(rows.filter(r=>!selected.includes(r.id)&&r.preview?.length)).slice(0,3);
  const unmapped=rows.filter(r=>r.issue?.code==='unmapped').length;
  if(!admin)return <p role="alert">{t('schoolAdminRequired')}</p>;
  const issueText=r=>r.issue?t('exIssue_'+r.issue.code,{header:r.issue.header||''}):'';
  const tabs=[['all',rows.length],['ready',counts.ready],['needs_fixing',counts.needs_fixing],['changed',counts.changed],['exported',counts.exported]].map(([k,n])=>({key:k,label:t('exTab_'+k),count:n}));
  async function useProfile(){await perform(async()=>{await auth.callApi('/api/portal/exports',{body:{action:'mapping',profileId:picked}});setBatch(null);setSensitive(null);await load();});}
  async function approve(){await perform(async()=>{const id=crypto.randomUUID(),body={action:'approve',id,mappingVersion:mapping.version,rows:rows.filter(r=>selected.includes(r.id)).map(r=>({id:r.id,revision:r.revision})),...(sensitive?{includeSensitive:true,sensitiveReason:sensitive}:{})};const result=await auth.callApi('/api/portal/exports',{body});setBatch({id:result.id,rows:body.rows,downloaded:false});setAcked(body.rows.map(r=>r.id));setMessage(t('exApproveDone'));});}
  async function download(){await perform(async()=>{const token=await auth.user.getIdToken();const response=await fetch('/api/portal/exports',{method:'POST',cache:'no-store',headers:{'X-Portal-School':auth.member.schoolId,'X-Portal-Version':String(auth.member.authVersion),Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'download',id:batch.id})});if(!response.ok)throw new Error((await response.json()).error);const disposition=response.headers.get('Content-Disposition')||'',name=/filename="([^"]+)"/.exec(disposition)?.[1]||'driveje-learners';const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setBatch(b=>({...b,downloaded:true}));setMessage(t('exDownloaded'));});}
  async function acknowledge(){await perform(async()=>{await auth.callApi('/api/portal/exports',{body:{action:'acknowledge',id:batch.id,rowIds:acked,reference:reference.trim()}});setBatch(null);setReference('');setMessage(t('exAckDone'));await load();});}
  async function runHeaderCheck(){await perform(async()=>{const headers=headersText.split(/[\t,\n]/).map(h=>h.trim()).filter(Boolean);const result=await auth.callApi('/api/portal/exports',{body:{action:'headerCheck',version:mapping.version,headers}});setHeaderResult(result);});}
  async function suggest(){await perform(async()=>{const {headers,examples}=parsePastedRows(sample.text);try{const r=await auth.callApi('/api/portal/exports',{body:{action:'suggest',headers,examples}});setSample(x=>({...x,suggestions:r.suggestions.map(sg=>({...sg,field:sg.field||'blank'})),examples,provider:r.provider,reviewed:false,error:''}));}catch(e){const text=t('spErr_'+e.message);setSample(x=>({...x,error:text===t('error')?t('exRefused'):text}));}});}
  async function saveSample(){await perform(async()=>{const cols=sample.suggestions.map(sg=>({field:sg.field,header:sg.header,transform:sg.field==='blank'?{type:'none'}:sg.transform}));await auth.callApi('/api/portal/exports',{body:{action:'mapping',columns:cols,sampleHeaders:sample.suggestions.map(sg=>sg.header),reviewed:true,suggestedBy:sample.provider,profileName:sample.name.trim(),format:'xlsx'}});setDrawer('');setSample({text:'',suggestions:null,examples:[],reviewed:false,name:'',provider:'',error:''});setBatch(null);setMessage(t('spSaved'));await load();});}
  const editSuggestion=(i,patch)=>setSample(x=>({...x,reviewed:false,suggestions:x.suggestions.map((sg,j)=>j===i?{...sg,...patch}:sg)}));
  const bands=sample.suggestions?sample.suggestions.reduce((a,sg)=>{a[confidenceBand(sg.field==='blank'&&sg.confidence===0?0:sg.confidence)]+=1;return a;},{high:0,medium:0,low:0,none:0}):null;
  const columnsTable=[
    {key:'sel',header:'',render:r=><input type="checkbox" className="h-4 w-4 accent-black" aria-label={t('exSelect',{name:r.name})} disabled={r.state==='needs_fixing'||busy} checked={selected.includes(r.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,r.id]:old.filter(x=>x!==r.id))}/>},
    {key:'name',header:t('exColLearner'),render:r=><Person name={r.name}/>},
    {key:'class',header:t('exColClass'),render:r=>r.licenceClass||'—'},
    {key:'stage',header:t('exColStage'),render:r=>r.stage?t('stage_'+r.stage):'—'},
    {key:'state',header:t('exColStatus'),render:r=><><StatusChip tone={STATE_TONES[r.state]}>{t('exState_'+r.state)}</StatusChip>{r.issue&&<small className="mt-1 block max-w-[240px] whitespace-normal text-[10px] text-brand-muted">{issueText(r)}</small>}</>},
    {key:'a',header:'',align:'right',render:r=><RowActions><LinkButton size="sm" href={`/portal/learners/${r.id}`}>{t('openAction')}</LinkButton></RowActions>},
  ];
  return <section className="grid gap-5">
    <PageHeader eyebrow={t('exEyebrow')} title={t('exTitle')} description={t('exDesc')} actions={<><Button variant="secondary" onClick={()=>setDrawer('sample')}>{t('spOpen')}</Button>{mapping?.sampleHeaders&&<Button variant="secondary" onClick={()=>{setHeaderResult(null);setDrawer('template');}}>{t('exTemplate')}</Button>}<Button variant="secondary" onClick={()=>load()}>{t('refreshAction')}</Button></>}/>
    {failed&&<ErrorState title={t('exLoadError')} body={t('exLoadErrorBody')} retryLabel={t('retry')} onRetry={()=>load()}/>}
    {message&&<Notice role="status">{message}</Notice>}{error&&<Notice tone="error">{error}</Notice>}
    {!data&&!failed&&<p role="status" className="text-xs">{t('loading')}</p>}
    {data&&<>
      <Card title={t('exProfile')} aside={t('exProfileNote')}>
        <div role="radiogroup" aria-label={t('exProfile')} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{profiles.map(p=><button key={p.id} type="button" role="radio" aria-checked={picked===p.id} onClick={()=>setPicked(p.id)} className={`grid content-start gap-2 rounded-[14px] border p-4 text-left ${picked===p.id?'border-black bg-brand-cream shadow-[inset_0_0_0_1px_#000]':'border-black/10 bg-white'}`}><strong className="text-[13px]">{t('exProf_'+key(p.id))}</strong><span className="text-[11px] text-brand-muted">{t('exProfD_'+key(p.id))}</span><span><StatusChip tone={p.status==='approved'?'dark':'orange'}>{p.status==='approved'?`${t('exApproved')} · ${p.version}`:t('exDraft')}</StatusChip></span></button>)}</div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-brand-muted">{mapping?.version?t('exCurrent',{name:current?t('exProf_'+key(current.id)):(mapping.profileName||mapping.version),version:current?current.version:mapping.version}):t('exNoProfile')}</p><Button disabled={busy||!picked||picked===mapping?.profileId||profiles.find(p=>p.id===picked)?.status!=='approved'} onClick={useProfile}>{t('exUse')}</Button></div>
      </Card>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px] xl:items-start">
        <Card title={t('exQueue')}>
          <PillTabs label={t('exQueue')} tabs={tabs} value={tab} onChange={setTab}/>
          <DataTable columns={columnsTable} rows={shown} empty={<EmptyState title={t('exNoRows')}/>}/>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Button disabled={busy||!selected.length||!mapping?.version} onClick={approve}>{t('exApprove')}</Button>{data.nextCursor&&<Button variant="secondary" disabled={busy} onClick={()=>load(data.nextCursor)}>{t('loadMore')}</Button>}</div>
        </Card>
        <Card title={t('exGuards')}><ul className="grid gap-2.5 text-xs">
          {['exG_text','exG_dates','exG_formula','exG_neverCut','exG_ref'].map(k=><li key={k} className="flex gap-2.5"><span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-black text-[11px] font-black text-brand-yellow">✓</span><span>{t(k)}</span></li>)}
          <li className="flex gap-2.5"><span aria-hidden="true" className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-black ${unmapped?'bg-[#9d3325] text-white':'bg-black text-brand-yellow'}`}>{unmapped?'!':'✓'}</span><span>{unmapped?t('exG_unmapped',{n:unmapped}):t('exG_unmappedNone')}</span></li>
          <li className="flex gap-2.5"><span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e7e2d0] text-[11px] font-black">–</span><span>{t(sensitive?'exG_sensitiveOn':'exG_sensitiveOff')}</span></li></ul>
          <div className="mt-4 flex flex-wrap gap-2">{sensitive?<Button size="sm" variant="secondary" onClick={()=>setSensitive(null)}>{t('exSensitiveOffAgain')}</Button>:<Button size="sm" variant="secondary" disabled={!mapping?.version} onClick={()=>setDrawer('sensitive')}>{t('exSensitiveOpen')}</Button>}</div>
          {data.notTracked?.length>0&&<p className="mt-4 text-[10px] text-brand-muted">{t('exStandard',{version:data.standardVersion,n:data.notTracked.length,fields:data.notTracked.join(', ')})}</p>}
        </Card>
      </div>
      {batch&&<Card title={t('exBatch')}><p className="mb-3 text-xs text-brand-muted">{t('exBatchHint')}</p>{sensitive&&<div className="mb-3"><Notice>{t('exSensitiveActive')}</Notice></div>}
        <div className="flex flex-wrap items-center gap-3"><Button disabled={busy} onClick={download}>{t('exDownload')}</Button></div>
        {batch.downloaded&&<div className="mt-5 grid gap-4 border-t border-black/10 pt-5"><Field label={t('exImportRef')} hint={t('exImportRefHint')}><TextInput value={reference} maxLength={120} onChange={e=>setReference(e.target.value)}/></Field><fieldset className="grid gap-2"><legend className="mb-1 text-xs font-bold">{t('exPickRows')}</legend>{batch.rows.map(r=><Checkbox key={r.id} label={rows.find(x=>x.id===r.id)?.name||'—'} checked={acked.includes(r.id)} onChange={e=>setAcked(old=>e.target.checked?[...new Set([...old,r.id])]:old.filter(x=>x!==r.id))}/>)}</fieldset><div><Button disabled={busy||!reference.trim()||!acked.length} onClick={acknowledge}>{t('exConfirmImported')}</Button></div></div>}
      </Card>}
      <Card title={t('exPreview')} aside={t('exPreviewNote')}>{columns.length===0?<p className="text-xs text-brand-muted">{t('exNoPreview')}</p>:<div className="overflow-auto"><table className="w-full border-collapse text-xs"><thead><tr>{columns.slice(0,8).map(c=><th key={c.field} scope="col" className="whitespace-nowrap bg-brand-paper px-2.5 py-3 text-left text-[10px] font-bold uppercase tracking-wide text-brand-muted">{c.header}<span className="mt-0.5 block text-[10px] font-semibold normal-case tracking-normal text-[#754413]">{transformLabel(t,c.transform)}</span></th>)}</tr></thead><tbody>{previewRows.length===0?<tr><td className="px-2.5 py-3.5 text-brand-muted" colSpan={Math.min(8,columns.length)}>{t('exNoSample')}</td></tr>:previewRows.map(r=><tr key={r.id} className="border-b border-black/10 last:border-0">{columns.slice(0,8).map((c,i)=><td key={c.field} className="whitespace-nowrap px-2.5 py-3.5 tabular-nums">{r.preview[i]??''}</td>)}</tr>)}</tbody></table></div>}{columns.length>8&&<p className="mt-3 text-[11px] text-brand-muted">{t('exMoreCols',{n:columns.length-8})}</p>}</Card>
      <Card title={t('exHistory')} aside={t('exHistoryNote')}><DataTable rowKey={b=>b.id} rows={history} empty={<EmptyState title={t('exHistoryEmpty')}/>} columns={[{key:'d',header:t('exColDate'),render:b=>formatDate(b.approvedAt.slice(0,10),language)},{key:'p',header:t('exColProfile'),render:b=>b.profile||'—'},{key:'r',header:t('exColRows'),render:b=>b.rows},{key:'c',header:t('exColConfirmed'),render:b=><StatusChip tone={b.confirmedRows>=b.rows?'dark':'yellow'}>{`${b.confirmedRows} / ${b.rows}`}</StatusChip>}]}/></Card>
    </>}
    <Drawer wide open={drawer==='sample'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('spTitle')} description={t('spDesc')} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('cancel')}</Button>{sample.suggestions?<Button disabled={busy||!sample.reviewed||!sample.name.trim()} onClick={saveSample}>{t('spApprove')}</Button>:<Button disabled={busy||!sample.text.trim()} onClick={suggest}>{t('spSuggest')}</Button>}</>}>
      <Notice>{t('spNotice')}</Notice>
      {!sample.suggestions?<><p className="text-xs font-bold">{t('spStep1')}</p><Field label={t('spPaste')} hint={t('spPasteHint')}><Textarea rows={6} value={sample.text} onChange={e=>setSample(x=>({...x,text:e.target.value,error:''}))}/></Field>{sample.error&&<Notice tone="error">{sample.error}</Notice>}</>
      :<><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-bold">{t('spStep2')}</p><Button size="sm" variant="secondary" onClick={()=>setSample(x=>({...x,suggestions:null,reviewed:false}))}>{t('spReplace')}</Button></div>
        <DataTable rowKey={r=>r.header} rows={sample.suggestions} columns={[
          {key:'h',header:t('spColHeader'),render:r=><strong>{r.header}</strong>},
          {key:'e',header:t('spColExample'),render:r=>sample.examples[0]?.[sample.suggestions.indexOf(r)]||'—'},
          {key:'f',header:t('spColField'),render:r=>{const i=sample.suggestions.indexOf(r);return <><Select aria-label={`${t('spColField')}: ${r.header}`} value={r.field} onChange={e=>editSuggestion(i,{field:e.target.value})}><option value="blank">{t('spLeaveOut')}</option>{STANDARD_FIELDS.map(f=><option key={f.key} value={f.key}>{t('exField_'+f.key)}</option>)}</Select>{isSensitiveField(r.field)&&<small className="mt-1 block text-[10px] text-brand-muted">{t('spSensitive')}</small>}</>;}},
          {key:'t',header:t('spColTransform'),render:r=>{const i=sample.suggestions.indexOf(r),k=presetKeyOf(r.transform);return r.field==='blank'?'—':<Select aria-label={`${t('spColTransform')}: ${r.header}`} value={k} onChange={e=>editSuggestion(i,{transform:PRESETS[e.target.value]||r.transform})}>{k==='map'&&<option value="map">{t('spTf_map')}</option>}{Object.keys(PRESETS).map(p=><option key={p} value={p}>{t('spTf_'+p)}</option>)}</Select>;}},
          {key:'c',header:t('spColConfidence'),render:r=>{const band=r.field==='blank'&&r.confidence===0?'none':confidenceBand(r.confidence);return band==='none'?<StatusChip tone="red">{t('spNoMatch')}</StatusChip>:<StatusChip tone={band==='high'?'dark':band==='medium'?'orange':'red'}>{Math.round(r.confidence*100)}% {t(band==='high'?'spHigh':band==='medium'?'spMedium':'spLow')}</StatusChip>;}},
        ]}/>
        <p className="text-[11px] text-brand-muted">{t('spSummary',{high:bands.high,medium:bands.medium,low:bands.low,none:bands.none})}</p>
        <Field label={t('spName')} hint={t('spNameHint')}><TextInput value={sample.name} maxLength={80} onChange={e=>setSample(x=>({...x,name:e.target.value}))}/></Field>
        <Checkbox label={t('spReviewed')} checked={sample.reviewed} onChange={e=>setSample(x=>({...x,reviewed:e.target.checked}))}/>
        <p className="text-[11px] text-brand-muted">{t('spTestNote')}</p>{error&&<Notice tone="error">{error}</Notice>}</>}
    </Drawer>
    <Drawer open={drawer==='sensitive'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('exSensitiveTitle')} description={t('exSensitiveDesc')} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('cancel')}</Button><Button variant="dangerSolid" onClick={()=>{setSensitive(reason);setDrawer('');}}>{t('exSensitiveOn')}</Button></>}>
      <Notice tone="error">{t('exSensitiveWarn')}</Notice>
      <Field label={t('exSensitiveReason')}><Select value={reason} onChange={e=>setReason(e.target.value)}>{REASONS.map(r=><option key={r} value={r}>{t('exReason_'+r)}</option>)}</Select></Field>
    </Drawer>
    <Drawer open={drawer==='template'} onClose={()=>setDrawer('')} closeLabel={t('close')} title={t('exTemplateTitle')} description={t('exTemplateDesc')} footer={<><Button variant="secondary" onClick={()=>setDrawer('')}>{t('close')}</Button><Button disabled={busy||!headersText.trim()} onClick={runHeaderCheck}>{t('exTemplateRun')}</Button></>}>
      <Field label={t('exTemplateHeaders')}><Textarea rows={4} value={headersText} onChange={e=>setHeadersText(e.target.value)}/></Field>
      {headerResult&&<Notice tone={headerResult.ok?'info':'error'}>{headerResult.ok?t('exTemplateOk'):headerResult.reordered?t('exTemplateReordered'):t('exTemplateBad',{missing:headerResult.missing.join(', ')||'—',extra:headerResult.extra.join(', ')||'—'})}</Notice>}
    </Drawer>
  </section>;
}
