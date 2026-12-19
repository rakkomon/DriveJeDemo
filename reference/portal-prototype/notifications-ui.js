window.DriveJeNotificationsUI=function({D,getState:S,getActor:A,e,btn,pill,heading,empty,commit,nav,schedule}){
  const items=()=>D.notificationsFor(S(),A());
  const unread=()=>items().filter(n=>n.status==='open'&&n.readAt===null).length;
  function card(n){
    return `<article class="panel notification-card ${n.readAt===null&&n.status==='open'?'unread':''}"><div class="section-head"><h3>${e(n.title)}</h3>${pill(n.status==='resolved'?'Resolved':n.readAt===null?'Unread':'Read')}</div><p>${e(n.body)}</p><p class="hint">${n.status==='resolved'?'This item is no longer actionable. History is retained.':n.actionable?'Action still needed — reading this does not complete the request.':'Update for your information.'}</p><div class="actions">${n.status==='open'&&n.target?btn(n.type==='AssignmentRequested'?'Review learner':n.type==='NextStep'&&n.target.action==='book'?'Schedule learner':'Open details','notification-open',{id:n.id},'small primary'):''}${n.readAt===null?btn('Mark read','notification-read',{id:n.id},'small'):''}</div></article>`;
  }
  function view(){
    const all=items(),open=all.filter(n=>n.status==='open'),history=all.filter(n=>n.status==='resolved');
    return heading('Notifications','Updates for your role. Read status is separate from completing an action.',btn('Mark all read','notifications-read-all',{},'small'))+
      `<section><h2>Current (${open.length}) · ${unread()} unread</h2>${open.map(card).join('')||empty('You’re up to date','New bookings and payment-confirmed instructor requests appear here.')}</section>`+
      `<details class="notification-history"><summary>Resolved history (${history.length})</summary>${history.map(card).join('')||'<p>No resolved notifications.</p>'}</details>`;
  }
  function today(){
    const actionable=items().filter(n=>n.status==='open'&&n.actionable);
    return `<section class="today-notifications"><div class="section-head"><h2>${A().role==='admin'?'Booking and assignment alerts':'Learners needing your attention'}</h2>${btn('All notifications ('+unread()+' unread)','nav',{view:'notifications'},'small')}</div>${actionable.slice(0,3).map(card).join('')||'<p class="sub">No pending learner actions. Payment-confirmed requests will appear here.</p>'}${actionable.length>3?'<p class="hint">More actions are available in Notifications.</p>':''}</section>`;
  }
  function action(kind,id){
    if(kind==='notifications-read-all'){commit(kind,{});return;}
    const n=items().find(x=>x.id===id);if(!n)throw new Error('Notification unavailable.');
    commit('notification-read',{id});
    if(kind==='notification-open'&&n.status==='open'&&n.target){
      if(n.target.action==='book')schedule('',n.enrolmentId);
      else nav(n.target.view,n.target.id);
    }
  }
  return {view,today,unread,action};
};
