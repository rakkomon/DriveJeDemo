(function(root,factory){
  const base=typeof module==='object'&&module.exports?require('./operations.js'):root.DriveJeDemo;
  const api=factory(base);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveJeDemo=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B){
  'use strict';
  const check=(ok,message)=>{if(!ok)throw new Error(message);};
  const suitable=(s,p)=>s.instructors.some(i=>i.id===p.instructor&&i.active!==false&&i.classes.includes(p.licence));
  const current=(s,p)=>s.assignments.find(r=>r.id===p.assignmentId&&r.version===p.assignmentVersion&&r.instructorId===p.instructor);
  function event(s,type,p,extra={}){
    const entry={id:B.uid('workflow'),type,schoolId:p.schoolId,enrolmentId:p.id,at:s.now,...extra};
    s.workflowEvents.push(entry);
    s.audit.unshift({id:entry.id,at:s.now,actor:extra.actorId||'Demo workflow',command:type,target:p.id,detail:type,before:null,after:B.clone(entry)});
    return entry;
  }
  function request(s,p,trigger){
    if(!p.payments.some(x=>x.status==='paid')||current(s,p))return;
    if(!suitable(s,p)){p.assignmentStatus='needs-assignment';return;}
    const r={id:B.uid('assignment'),schoolId:p.schoolId,enrolmentId:p.id,instructorId:p.instructor,version:p.assignmentVersion||1,triggerEventId:trigger,status:'pending',requestedAt:s.now,decidedAt:null};
    s.assignments.push(r);p.assignmentId=r.id;p.assignmentVersion=r.version;p.assignmentStatus='pending';
    event(s,'AssignmentRequested',p,{requestId:r.id,triggerEventId:trigger});
  }
  function migrate(previous){
    const s=B.clone(previous);
    if(s.assignmentSchema===1)return s;
    s.assignmentSchema=1;s.assignments=[];s.workflowEvents=[];s.paymentReceipts=[];
    for(const p of s.learners){
      p.assignmentVersion=1;p.assignmentStatus='waiting-payment';
      // Only legacy active, paid enrolments receive a documented opening assignment.
      if(['active','completed'].includes(p.status)&&p.payments.some(x=>x.status==='paid')&&suitable(s,p)){
        const r={id:B.uid('opening'),schoolId:p.schoolId,enrolmentId:p.id,instructorId:p.instructor,version:1,triggerEventId:'legacy-opening',status:'accepted',requestedAt:s.now,decidedAt:s.now,migration:true};
        s.assignments.push(r);p.assignmentId=r.id;p.assignmentStatus='accepted';
        event(s,'AssignmentAccepted',p,{requestId:r.id,source:'Legacy paid active opening assignment'});
      }
    }
    return s;
  }
  function seed(){return migrate(B.seed());}
  function canTeach(s,p,stage,day){
    if(!suitable(s,p))return 'Assign an active qualified instructor first.';
    if(current(s,p)?.status!=='accepted')return 'Instructor acceptance is required before scheduling.';
    return B.canTeach(s,p,stage,day);
  }
  function reviewLessons(s,p,reason,index){
    for(const l of s.lessons)if(l.learnerId===p.id&&['scheduled','checked-in'].includes(l.status)&&B.date(l.day,l.time)+l.duration*60000>s.now&&(index===undefined||B.paymentIndex(p,l.stage)===index))l.reviewReason=reason;
  }
  function dispatch(previous,a,c,payload={}){
    let s=migrate(previous);const p={...payload};
    const admin=()=>check(a.role==='admin','Only the school admin can do this.');
    if(c==='payment-replay'){
      admin();const receipt=s.paymentReceipts.find(x=>x.eventId===p.eventId);check(receipt,'Choose a recorded payment event.');
      return dispatch(s,a,receipt.command,receipt.payload);
    }
    if(c==='payment'||c==='payment-record'){
      if(c==='payment-record')admin();else check(a.role==='simulator','Only the demo payment simulator can confirm payments.');
      p.eventId=p.eventId||B.uid('payment');
      const prior=s.paymentReceipts.find(x=>x.eventId===p.eventId);
      if(prior){check(prior.payload.learnerId===p.learnerId&&prior.payload.index===p.index&&prior.payload.amount===p.amount,'Payment event ID conflicts with its original payload.');return s;}
      s=B.dispatch(s,a,c,p);
      const l=B.person(s,p.learnerId);
      s.paymentReceipts.push({eventId:p.eventId,command:c,payload:B.clone(p)});
      const ev=event(s,'PaymentConfirmed',l,{paymentEventId:p.eventId,stageIndex:p.index});
      const r=current(s,l);
      if(!r)request(s,l,ev.id);
      else if(r.status==='accepted')event(s,'StageReady',l,{instructorId:l.instructor,stageIndex:p.index,triggerEventId:ev.id});
      s.revision++;return s;
    }
    if(c==='assignment-accept'||c==='assignment-decline'){
      const r=s.assignments.find(x=>x.id===p.id);check(r,'Assignment request not found.');
      const l=B.person(s,r.enrolmentId);
      check(a.role==='instructor'&&a.id===r.instructorId,'Only the nominated instructor can decide this request.');
      check(current(s,l)?.id===r.id&&r.status==='pending'&&suitable(s,l),'This assignment is stale or unavailable.');
      check(l.status==='active'&&l.payments.some(x=>x.status==='paid'),'Payment must be confirmed before accepting this learner.');
      if(c==='assignment-decline')check(p.reason?.trim().length>=3,'A decline reason is required.');
      r.status=c==='assignment-accept'?'accepted':'declined';r.decidedAt=s.now;r.decidedBy=a.id;r.reason=p.reason?.trim()||'';
      l.assignmentStatus=r.status;
      event(s,r.status==='accepted'?'AssignmentAccepted':'AssignmentDeclined',l,{requestId:r.id,actorId:a.id,reason:r.reason});s.revision++;return s;
    }
    if(c==='reassign'){
      admin();const l=B.person(s,p.learnerId),r=current(s,l);
      check(l.instructor!==p.instructor||r?.status!=='accepted','This instructor already accepted the learner.');
      s=B.dispatch(s,a,c,p);const next=B.person(s,p.learnerId);
      if(r){const old=s.assignments.find(x=>x.id===r.id);old.status='superseded';old.supersededAt=s.now;event(s,'AssignmentSuperseded',next,{requestId:r.id,actorId:a.id});}
      next.assignmentVersion=(l.assignmentVersion||0)+1;delete next.assignmentId;next.assignmentStatus='waiting-payment';
      request(s,next,B.uid('reassignment'));reviewLessons(s,next,'Instructor reassigned: review this lesson in the calendar.');return s;
    }
    if(c==='schedule'||c==='reschedule'){
      const l=B.person(s,p.learnerId);check(current(s,l)?.status==='accepted','Instructor acceptance is required before scheduling.');
      check(p.instructor===l.instructor,'Schedule with the accepted main instructor; reassign first to change instructors.');
    }
    s=B.dispatch(s,a,c,p);
    if(c==='walkin'||c==='walkin-demo'){
      const l=s.learners.at(-1);delete l.assignmentId;l.assignmentVersion=1;l.assignmentStatus='waiting-payment';
    }
    if(c==='payment-void'){
      const l=B.person(s,p.learnerId);event(s,'PaymentReversed',l,{stageIndex:p.index,reason:p.reason,actorId:a.id});
      reviewLessons(s,l,'Stage payment reversed: contact the office before teaching.',p.index);
    }
    return s;
  }
  return {...B,seed,migrate,dispatch,canTeach,currentAssignment:current,suitableInstructor:suitable,prerequisiteReason:B.canTeach};
});
