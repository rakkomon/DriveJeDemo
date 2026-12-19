// Local-only interactions. No fetch, Firebase, storage, telemetry or app imports.
const $=selector=>document.querySelector(selector);
const cleanMode=new URLSearchParams(location.search).get('clean')==='1';
function cleanText(text){return text.replace(/ · counts are fictional/g,'').replace(/ · fictional capacity for design/g,'').replace(/Fictional placeholder — invalid in the real product./g,'Check your identity number.').replace(/TO_CONFIRM/gi,'Awaiting confirmation').replace(/Design contents/g,'All screens').replace(/Designs/g,'Home').replace(/DriveJe design/g,'DriveJe').replace(/Design interaction/g,'Details').replace(/fictional local event/gi,'local event').replace(/fictional,? /gi,'').replace(/\bfictional\b/gi,'').replace(/illustrative snapshot/gi,'Snapshot').replace(/illustrative only/gi,'Preview').replace(/illustrative,? /gi,'').replace(/\billustrative\b/gi,'').replace(/alternate mock state/gi,'alternate state').replace(/mock /gi,'').replace(/\bmock\b/gi,'preview').replace(/design[- ]reference/gi,'preview').replace(/design prototype/gi,'preview').replace(/\s*·\s*$/,'').replace(/\(\s*\)/g,'');}
function cleanPresentation(){
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){if(node.parentElement.closest('script,style'))continue;const text=cleanText(node.data);if(text!==node.data)node.data=text;}
  for(const node of document.querySelectorAll('[aria-label],input[placeholder]'))for(const attr of ['aria-label','placeholder'])if(node.hasAttribute(attr)){const old=node.getAttribute(attr),next=cleanText(old);if(old!==next)node.setAttribute(attr,next);}
  for(const a of document.querySelectorAll('a[href]')){const raw=a.getAttribute('href');if(raw.startsWith('#'))continue;const url=new URL(raw,location.href);if(url.pathname.endsWith('.html')&&url.protocol===location.protocol){url.searchParams.set('clean','1');if(a.href!==url.href)a.href=url.href;}}
  document.title=cleanText(document.title);
}
if(cleanMode){
  document.documentElement.classList.add('clean');cleanPresentation();
  const observer=new MutationObserver(()=>{observer.disconnect();cleanPresentation();observer.observe(document.body,{childList:true,subtree:true,characterData:true});});
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
}
let timer;
function toast(text){$('.toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>{$('.toast').textContent='';},6500);}
function modal(title,html,confirm='Got it',callback=()=>{}){
  $('#dialog-title').textContent=title;$('#dialog-body').innerHTML=html;
  const button=$('#dialog-confirm');button.textContent=confirm;button.onclick=()=>{callback();$('#mock-dialog').close();};
  $('#mock-dialog').showModal();
}
const notes={
  payments:['Payments are a separate workflow','The design keeps actual receipts separate from registration completeness. Early cash must be reconciled, not hidden or falsely marked as stage 1 paid. This page is outside the requested mock screens.'],
  language:['Language review','The visual reference is in English. The production pilot needs BM parity and reviewed learner notice wording. No translation is simulated here.'],
  summary:['Analytics export','This is fictional aggregate data. The production analytics dashboard is after go-live; no report is generated here.'],
  milestone:['Record a verified milestone','Choose the learner, milestone, result date and evidence. The server will validate prerequisites and append an audit event. This mock does not certify an exam pass.'],
  intake:['Saturday 28 November · KPP01','18 of 20 seats is fictional design data. A real intake needs confirmed capacity and paid, registered eligibility. Overflow goes to the next published eligible intake, or a visible waitlist.'],
  correction:['Request a correction','The real product creates a durable notification intent and links the learner to the authenticated form. This offline mock sends no email.'],
  verify:['Verification blocked','The illustrated learner still needs postcode and licence history. The fictional IC is deliberately invalid. Complete and review those fields before enabling payment allocation or export.'],
  generate:['MyDiims generation is blocked','The vendor import template and upsert contract are TO_CONFIRM. The column preview is illustrative. Do not upload this design’s values into a management system.'],
  approve:['Batch approval needs a confirmed mapping','Real approval pins exact record revisions, field selection and adapter version. This mock cannot approve a real batch or authorize restricted data.'],
  activity:['Automation activity','The last-run rows are fictional. The real service will show retry attempts, safe error codes and a human recovery action without exposing identity values.'],
  missing:['Needs Metro’s answer','Payment stages, class capacity, notice and mandatory registration fields, MyDiims template, test-centre details, holidays, lesson length and actual fleet/roster remain unconfirmed.'],
  lesson:['Lesson details · future state','This lesson and learner are fictional. Instructor access will show only assigned teaching information and eligibility, with no money or identity fields.'],
  directions:['Pickup meeting point','The design uses the school meeting point. No home address or external map is opened.'],
  office:['Contact the office','In the product, this opens the school’s approved contact channel. No recipient or telephone number is invented here.'],
  schedule:['Scheduling is after the narrowed pilot','Instructor Today illustrates the future design. It does not imply a live calendar or reservation engine.'],
  note:['Design interaction','This control illustrates the intended product flow only. No live record changes.']
};
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('click',e=>{
  const switcher=e.target.closest('.switch');
  if(switcher){
    if(switcher.dataset.phase!=='Pilot core'&&switcher.dataset.phase!=='Pilot basic'){
      modal('Policy or later-phase feature','This automation stays off until its policy and implementation gates are met. A UI toggle must not bypass them.');return;
    }
    switcher.setAttribute('aria-checked',String(switcher.getAttribute('aria-checked')!=='true'));
    toast('Mock toggle changed for this page only. No service was started.');return;
  }
  const tab=e.target.closest('[data-tab]');
  if(tab){document.querySelectorAll('[data-tab]').forEach(t=>t.classList.toggle('active',t===tab));document.querySelectorAll('tr[data-filter]').forEach(r=>r.hidden=tab.dataset.tab!=='all'&&r.dataset.filter!==tab.dataset.tab);return;}
  const button=e.target.closest('[data-action]');if(!button)return;e.preventDefault();
  const action=button.dataset.action;
  if(action==='close'){$('#mock-dialog').close();return;}
  if(action==='refresh'){toast('Mock view refreshed. No server request was made.');return;}
  if(action==='reset-range'){$('#date-range').selectedIndex=0;$('#date-range').dispatchEvent(new Event('change'));return;}
  if(action==='accept'){
    modal('Accept this booking request?','<p>Acceptance invites the learner to complete registration. It does not mark a payment received or reserve an intake seat.</p>','Accept mock request',()=>{const row=button.closest('tr');row.dataset.filter='accepted';const move=document.createElement('button');move.className='btn secondary small';move.dataset.action='move';move.textContent='Move to intake';row.querySelector('.actions').append(move);row.querySelector('[data-registration]').innerHTML='<span class="pill orange">Registration invited</span>';button.textContent='Accepted';button.disabled=true;toast('Mock request accepted. Open Learner registration from the contents page.');});return;
  }
  if(action==='decline'){
    modal('Decline with a reason','<p>A fixed reason code supports review and analytics without personal text.</p><label class="field">Reason<select id="decline-reason"><option>No suitable intake</option><option>Eligibility not met</option><option>Learner withdrew</option><option>Duplicate request</option><option>Other — office review</option></select></label>','Decline mock request',()=>{const row=button.closest('tr');row.querySelector('[data-registration]').innerHTML='<span class="pill red">Declined · '+$('#decline-reason').value+'</span>';row.querySelectorAll('button').forEach(b=>b.disabled=true);toast('Mock decline recorded; no email sent.');});return;
  }
  if(action==='move'){const request=button.closest('tr[data-filter]');if(request&&request.dataset.filter!=='accepted')return;
    modal('Move / propose another intake','<p>The server first rechecks registration, payment and seat capacity. Incomplete learners receive a preference only; a confirmed move releases the old seat atomically.</p><label class="field">Intake<select><option>28 Nov · 10:00 · 2 seats (fictional)</option><option>29 Nov · 10:00 · full (fictional)</option><option>5 Dec · 10:00 · 6 seats (fictional)</option></select></label><label class="field">Reason<select><option>Learner requested change</option><option>School rescheduled</option><option>Capacity reconciliation</option></select></label>','Preview move',()=>toast('Mock move preview only. No seat or stage was changed.'));return;
  }
  if(action==='reveal'){
    modal('Reveal restricted identity','<p>In the product this requires a current school-admin membership, recent sign-in and a durable audit event before disclosure. The value here is a fictional, invalid placeholder.</p><label class="field">Purpose<select><option>Verify registration evidence</option><option>Review approved export fields</option></select></label>','Reveal mock value',()=>{const input=$('#identity-number');if(input)input.value='000000-00-0000';const li=document.createElement('li');li.innerHTML='<strong>Mock identity reveal</strong><small>Purpose: registration review · fictional local event</small>';$('#audit-list')?.prepend(li);toast('Fictional identifier revealed; local audit illustration added.');});return;
  }
  if(action==='save'){toast('Mock edits saved in this view only. A real save reruns validation and audits changed field IDs.');const li=document.createElement('li');li.innerHTML='<strong>Mock review edits saved</strong><small>No values persisted; export approval would be rechecked.</small>';$('#audit-list')?.prepend(li);return;}
  if(action==='batch'){
    const count=document.querySelectorAll('[data-export-select]:checked').length;
    modal('Review selected batch',`<p>${count} fictional row${count===1?'':'s'} selected. Mapping remains unconfirmed, so generation stays blocked. Actual identity values are never displayed in this default preview.</p>`);return;
  }
  if(action==='setting'){modal(button.dataset.title,`<p>This card opens the dedicated ${button.dataset.title.toLowerCase()} editor in the proposed product. Current answers, not original import placeholders, determine its missing count.</p><p>See the architecture revision for fields, command validation and release gates.</p>`);return;}
  if(action==='draft'){toast('Mock draft saved locally in the visible form only. No browser storage or server is used.');return;}
  if(action==='continue'){modal('Check your identity details','<p>The value 000000-00-0000 is deliberately invalid. The real server rejects it. This mock stops here so a placeholder can never be mistaken for successful verification.</p>');return;}
  const [title,body]=notes[action]||notes.note;modal(title,`<p>${body}</p>`);
});
$('#school-switch')?.addEventListener('change',e=>{if(e.target.selectedIndex){modal('Metro Puchong is a separate school','<p>A real switch requires a separate active membership and clears the current school’s data. This reference contains only the fictional Subang dataset, so the selection will stay on Subang.</p>');e.target.selectedIndex=0;}});
$('#date-range')?.addEventListener('change',e=>{const empty=e.target.selectedIndex===1;$('#analytics-busy').hidden=empty;$('#analytics-empty').hidden=!empty;});
$('#compare')?.addEventListener('change',e=>document.querySelectorAll('.metric .trend').forEach(t=>t.hidden=!e.target.checked));
$('#class-filter')?.addEventListener('change',e=>{document.querySelectorAll('[data-licence]').forEach(card=>card.hidden=e.target.value!=='all'&&card.dataset.licence!==e.target.value);toast('Illustrative cards filtered; stage counts remain the fictional all-class reference.');});
$('#select-all')?.addEventListener('change',e=>document.querySelectorAll('[data-export-select]').forEach(box=>box.checked=e.target.checked));
$('#restricted-export')?.addEventListener('change',e=>{if(e.target.checked){modal('Separate sensitive-export permission','<p>The real export must check the approved vendor-required columns, recent authentication and recorded purpose. No sensitive export is enabled by this prototype.</p>');e.target.checked=false;}});
$('#document-type')?.addEventListener('change',e=>{const input=$('#registration-document');input.value=e.target.value==='ic'?'000000-00-0000':'FICTIONAL-PASSPORT';toast('Document type changed. The production form uses country-specific validation and does not derive DOB from a passport number.');});
