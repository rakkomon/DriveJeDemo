(function(root,factory){
  const base=typeof module==='object'&&module.exports?require('./acceptance.js'):root.DriveJeDemo;
  const api=factory(base);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.DriveJeDemo=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B){
  'use strict';
  const key=(...parts)=>JSON.stringify(parts);
  const teachingStage=p=>B.STAGES.includes(p.stage)?p.stage:'KPP02';
  function sync(previous){
    const s=B.migrate(previous);s.notificationSchema=1;s.notifications??=[];
    const wanted=new Map();
    function add(id,recipientId,p,type,title,body,target,actionable=true,at=s.now){
      wanted.set(id,{id,recipientId,schoolId:p.schoolId,enrolmentId:p.id,type,title,body,target,actionable,createdAt:at});
    }
    for(const p of s.learners){
      if(p.status==='requested')add(key('booking',p.id),'admin',p,'BookingRequested',p.name+' · New booking','Review the enrolment before requesting payment.',{view:'requests',id:p.id},true,p.requestedAt);
      if(p.status==='awaiting-payment')add(key('payment-due',p.id),'admin',p,'PaymentDue',p.name+' · Awaiting payment','The school accepted this booking. Instructor acceptance starts after payment confirmation.',{view:'payments',id:p.id},false,p.acceptedAt);
      const r=B.currentAssignment(s,p),paid=p.payments.some(x=>x.status==='paid');
      if(p.status==='active'&&paid&&(!B.suitableInstructor(s,p)||!r||r.status==='declined')){
        add(key('needs-assignment',p.id,p.assignmentVersion),'admin',p,'NeedsAssignment',p.name+' · Needs assignment',r?.reason?'Instructor declined: '+r.reason:'Choose an active qualified instructor for this paid learner.',{view:'assignments',id:p.id});
      }
      if(r?.status==='pending'&&p.status==='active'&&paid&&B.suitableInstructor(s,p)){
        add(key('request',r.id),r.instructorId,p,'AssignmentRequested',p.name+' · Payment confirmed','Awaiting your acceptance. '+(B.prerequisiteReason(s,p,teachingStage(p))||'Review this learner before scheduling.'),{view:'assignments',id:p.id},true,r.requestedAt);
      }
      if(r?.status==='accepted'&&p.status==='active'&&B.suitableInstructor(s,p)){
        const hasLesson=s.lessons.some(l=>l.learnerId===p.id&&l.instructor===p.instructor&&['scheduled','checked-in'].includes(l.status)&&B.date(l.day,l.time)+l.duration*60000>s.now);
        if(!hasLesson){const blocker=B.canTeach(s,p,teachingStage(p));
          add(key('next-step',r.id),r.instructorId,p,'NextStep',p.name+(blocker?' · Waiting for prerequisites':' · Ready to schedule'),blocker||'Learner accepted. Choose a lesson time; availability is checked when booking.',{view:blocker?'learner':'schedule',id:p.id,action:blocker?'view':'book'},true,r.decidedAt);
        }
      }
    }
    for(const ev of s.workflowEvents){
      const p=s.learners.find(p=>p.id===ev.enrolmentId);if(!p)continue;
      const r=B.currentAssignment(s,p);
      if(ev.type==='AssignmentAccepted'&&!ev.source&&r?.id===ev.requestId){
        add(key('accepted',ev.id),'admin',p,ev.type,p.name+' · Instructor accepted','The instructor accepted this learner. Scheduling still requires all prerequisites.',{view:'assignments',id:p.id},false,ev.at);
      }
      if(ev.type==='StageReady'&&p.instructor===ev.instructorId&&r?.status==='accepted'&&p.payments[ev.stageIndex]?.status==='paid'){
        add(key('stage',ev.id),ev.instructorId,p,ev.type,p.name+' · Stage payment confirmed','Stage '+(ev.stageIndex+1)+' is paid. Existing instructor acceptance is retained; check teaching prerequisites.',{view:'learner',id:p.id},false,ev.at);
      }
      if(ev.type==='PaymentReversed'&&p.payments[ev.stageIndex]?.status!=='paid'){
        add(key('reversed-admin',ev.id),'admin',p,ev.type,p.name+' · Payment reversed','Review this learner’s payment and affected future lessons. No automatic refund or cancellation occurred.',{view:'assignments',id:p.id},true,ev.at);
        if(B.suitableInstructor(s,p))add(key('reversed-instructor',ev.id,p.instructor),p.instructor,p,ev.type,p.name+' · Teaching payment blocked','A stage payment was reversed. Contact the school office before teaching affected lessons.',{view:'learner',id:p.id},true,ev.at);
      }
    }
    for(const n of s.notifications){
      const next=wanted.get(n.id);
      if(next){if(n.status!=='open'){n.readAt=null;n.resolvedAt=null;}Object.assign(n,next,{createdAt:n.createdAt,status:'open'});wanted.delete(n.id);}
      else if(n.status==='open'){n.status='resolved';n.resolvedAt=s.now;n.target=null;n.actionable=false;}
    }
    for(const n of wanted.values())s.notifications.push({...n,status:'open',readAt:null,resolvedAt:null});
    return s;
  }
  function visible(s,actor){
    if(actor.role!=='admin'&&(actor.role!=='instructor'||!s.instructors.some(i=>i.id===actor.id&&i.active!==false)))return [];
    const recipient=actor.role==='admin'?'admin':actor.id;
    const priority=n=>({AssignmentRequested:4,NeedsAssignment:4,PaymentReversed:3,BookingRequested:2,NextStep:1}[n.type]||0);
    return s.notifications.filter(n=>n.recipientId===recipient).sort((a,b)=>Number(b.status==='open')-Number(a.status==='open')||priority(b)-priority(a)||b.createdAt-a.createdAt||a.id.localeCompare(b.id));
  }
  function dispatch(previous,actor,command,payload={}){
    const s=sync(previous);
    if(command==='notification-read'||command==='notifications-read-all'){
      const own=visible(s,actor);
      const rows=command==='notification-read'?own.filter(n=>n.id===payload.id):own.filter(n=>n.status==='open');
      if(command==='notification-read'&&!rows.length)throw new Error('This notification is not available to your account.');
      for(const n of rows)if(n.readAt===null)n.readAt=s.now;
      s.revision++;return s;
    }
    return sync(B.dispatch(s,actor,command,payload));
  }
  return {...B,seed:()=>sync(B.seed()),migrate:sync,dispatch,notificationsFor:visible,teachingStage};
});
