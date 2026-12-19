window.DriveJeAcceptanceUI=function({D,getState:S,getRole:R,e,btn,pill,heading,empty,open,controls,field,commit}){
  const pending=()=>S().assignments.filter(r=>r.status==='pending'&&(R()==='admin'||r.instructorId===R()));
  function banner(){return `<div class="notice">${btn((R()==='admin'?'Instructor assignments':'New learners')+' · '+pending().length+' pending','nav',{view:'assignments'},'small')}<p>Payment confirmation creates an instructor request. Accept the learner before scheduling.</p></div>`;}
  function view(selected=''){
    const s=S(),admin=R()==='admin';
    const people=s.learners.filter(p=>(!selected||p.id===selected)&&(admin||p.instructor===R()));
    let html=heading(admin?'Instructor assignments':'New learners','Accept paid learners, review prerequisites, then schedule.',selected?btn('All learner requests','nav',{view:'assignments'},'small'):'');
    if(admin){const needs=people.filter(p=>p.payments.some(x=>x.status==='paid')&&(!D.suitableInstructor(s,p)||['declined','needs-assignment'].includes(p.assignmentStatus)));
      html+=`<section class="panel"><h2>Needs assignment (${needs.length})</h2>${needs.map(p=>`<p>${e(p.name)} · ${e(D.currentAssignment(s,p)?.reason||'No active qualified instructor')} ${btn('Reassign','ops-reassign',{id:p.id},'small')}</p>`).join('')||'<p>No learners need reassignment.</p>'}</section>`;
    }
    const rows=people.filter(p=>D.currentAssignment(s,p)).sort((a,b)=>Number(D.currentAssignment(s,b).status==='pending')-Number(D.currentAssignment(s,a).status==='pending'));
    html+=rows.map(p=>{const r=D.currentAssignment(s,p),stage=['KPP01','KPP02','KPP03','QTI','JPJ'].includes(p.stage)?p.stage:'KPP02';
      const gate=[D.canTeach(s,p,stage),D.prerequisiteReason(s,p,stage)].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' ')||'Ready to schedule; availability is checked when booking.';
      return `<section class="panel" style="margin-top:16px"><div class="section-head"><h2>${e(p.name)}</h2>${pill(r.status)}</div><p>${e(p.licence)} · ${e(p.packageSnapshot?.name||'Enrolled package')} · ${e(stage)}</p><p>Instructor: ${e(s.instructors.find(i=>i.id===r.instructorId)?.name)} · Assignment ${r.version}</p><p>${p.payments[D.paymentIndex(p,stage)]?.status==='paid'?'Stage payment confirmed':'Stage payment outstanding'} · ${e(gate)}</p>${r.reason?`<p>Decline reason: ${e(r.reason)}</p>`:''}<div class="actions">${!admin&&r.status==='pending'?btn('Accept learner','assignment-accept',{id:r.id},'primary')+btn('Decline learner','assignment-decline',{id:r.id}):''}${r.status==='accepted'?btn('Schedule learner','schedule',{learner:p.id},'primary'):''}${admin?btn('Assign instructor','ops-reassign',{id:p.id},'small'):''}${btn('View learner','learner',{id:p.id},'small')}</div></section>`;
    }).join('')||empty('No instructor requests yet','Confirm payment through School admin → Payments to create a request.');
    const notices=s.workflowEvents.filter(ev=>ev.type==='StageReady'&&(admin||ev.instructorId===R()));
    html+=`<section class="panel" style="margin-top:16px"><h2>Stage payment notifications</h2>${notices.map(ev=>`<p>${e(s.learners.find(p=>p.id===ev.enrolmentId)?.name)} · Stage ${ev.stageIndex+1} paid. Existing acceptance retained; check current prerequisites before booking.</p>`).join('')||'<p>No later-stage notifications yet.</p>'}</section>`;
    if(admin){html+=`<section class="panel" style="margin-top:16px"><h2>Lessons needing review</h2>${s.lessons.filter(l=>l.reviewReason).map(l=>`<p>${e(s.learners.find(p=>p.id===l.learnerId)?.name)} · ${e(l.day)} ${e(l.time)} · ${e(l.reviewReason)} ${btn('Review lesson','lesson',{id:l.id},'small')}</p>`).join('')||'<p>No flagged lessons.</p>'}<h2>Duplicate payment simulation</h2><p>Replay a recorded event. Requests and notifications must stay unchanged.</p>${s.paymentReceipts.map(r=>btn('Replay '+s.learners.find(p=>p.id===r.payload.learnerId)?.name+' stage '+(r.payload.index+1),'assignment-replay',{id:r.eventId},'small')).join('')||'<p>Record a payment first.</p>'}</section>`;}
    return html;
  }
  function action(kind,id){
    if(kind==='assignment-accept')commit(kind,{id});
    if(kind==='assignment-replay')commit('payment-replay',{eventId:id});
    if(kind==='assignment-decline')open('Decline learner',`<form data-form="assignment-decline" data-id="${e(id)}">${field('Reason', '<textarea name="reason" minlength="3" required></textarea>')}<p>The office will reassign the learner. Payment and enrolment are preserved.</p>${controls('Decline learner')}</form>`);
  }
  return {view,banner,action,pending};
};
