(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DriveJe = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 2;
  const STAGES = ['KPP01', 'KPP02', 'KPP03', 'QTI', 'JPJ'];
  const SKILLS = {
    KPP01: ['Road signs', 'Right of way', 'Safe road behaviour'],
    KPP02: ['Pre-drive checks', 'Hill start', 'Parallel parking', 'Three-point turn', 'S & Z bends'],
    KPP03: ['Observation & mirrors', 'Junctions', 'Lane changes', 'Speed control', 'Independent driving'],
    QTI: ['Circuit assessment', 'Road assessment'], JPJ: ['Official test attendance']
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  const date = (day, time = '00:00') => new Date(day + 'T' + time + ':00+08:00').getTime();
  const dayOf = timestamp => new Date(timestamp + 8 * 3600000).toISOString().slice(0, 10);
  const addDays = (day, n) => dayOf(date(day) + n * 86400000);
  const uid = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
  function assert(condition, message) { if (!condition) throw new Error(message); }
  function person(state, id) { const p = state.learners.find(x => x.id === id); assert(p, 'Learner not found.'); return p; }
  const motor = p => ['B2', 'B Full'].includes(p.licence);
  const paymentIndex = (p, stage) => stage === 'KPP01' ? 0 : motor(p) ? 1 : stage === 'KPP02' ? 1 : 2;
  function plan(licence) {
    return ['B2', 'B Full'].includes(licence)
      ? [{ name: 'Theory & registration', amount: 60000, status: 'paid' }, { name: 'Practical & tests', amount: 40000, status: 'paid' }]
      : [{ name: 'Theory & registration', amount: 72000, status: 'paid' }, { name: 'Circuit training', amount: 63000, status: 'paid' }, { name: 'Road, QTI & JPJ', amount: 45000, status: 'locked' }];
  }
  function seed() {
    const now = date('2026-10-18', '08:50');
    const base = (id, name, licence, stage, extra = {}) => ({ id, name, licence, stage, instructor: 'i1', schoolId: 'demo', status: 'active', phone: 'Demo contact', note: '', registered: true, theory: 'passed', ldlIssue: '2026-08-01', ldlExpiry: '2027-02-01', qti: false, ready: false, jpj: null, payments: plan(licence), baseline: { KPP01: 360, KPP02: 0, KPP03: 0 }, entitlement: { KPP02: ['B2', 'B Full'].includes(licence) ? 570 : 330, KPP03: ['B2', 'B Full'].includes(licence) ? 360 : 600, QTI: 30 }, ...extra });
    const learners = [
      base('s1', 'Aiman Hakim', 'DA', 'KPP02', { baseline: { KPP01: 360, KPP02: 120, KPP03: 0 }, note: 'Building confidence on hill starts. Give one instruction at a time.' }),
      base('s2', 'Mei Ling Tan', 'D', 'KPP03', { payments: plan('D').map(p => ({ ...p, status: 'paid' })), baseline: { KPP01: 360, KPP02: 330, KPP03: 480 }, note: 'Practise observation before changing lanes.' }),
      base('s3', 'Arjun Kumar', 'DA', 'KPP02', { baseline: { KPP01: 360, KPP02: 150, KPP03: 0 } }),
      base('s4', 'Sofia Amira', 'DA', 'KPP03', { payments: plan('DA').map(p => ({ ...p, status: 'paid' })), baseline: { KPP01: 360, KPP02: 330, KPP03: 360 }, ldlExpiry: '2026-11-02', note: 'LDL renewal needs attention before booking into November.' }),
      base('s5', 'Daniel Lim', 'D', 'KPP02', { payments: plan('D').map((p, i) => ({ ...p, status: i === 0 ? 'paid' : i === 1 ? 'due' : 'locked' })) }),
      base('s6', 'Nur Aisyah', 'B2', 'KPP02', { instructor: 'i2', baseline: { KPP01: 360, KPP02: 450, KPP03: 0 } }),
      base('s7', 'Adam Faris', 'DA', 'KPP01', { status: 'requested', requestedAt: now - 6 * 3600000, registered: false, theory: 'pending', ldlIssue: '', ldlExpiry: '', baseline: { KPP01: 0, KPP02: 0, KPP03: 0 }, payments: plan('DA').map(p => ({ ...p, status: 'locked' })) }),
      base('s8', 'Priya Devi', 'DA', 'KPP01', { status: 'awaiting-payment', acceptedAt: now - 70 * 3600000, requestedAt: now - 80 * 3600000, payBy: now + 2 * 3600000, registered: false, theory: 'pending', ldlIssue: '', ldlExpiry: '', baseline: { KPP01: 0, KPP02: 0, KPP03: 0 }, payments: plan('DA').map((p, i) => ({ ...p, status: i === 0 ? 'due' : 'locked' })) })
    ];
    const lesson = (id, learnerId, stage, time, duration, vehicle, status = 'scheduled', day = '2026-10-18', instructor = 'i1') => ({ id, learnerId, stage, day, time, duration, vehicle, instructor, status, schoolId: 'demo', location: stage === 'KPP03' ? 'Road route • Gate B' : 'Practice circuit • Bay 2', token: uid('checkin'), checkedAt: null });
    return { version: VERSION, revision: 0, now, school: 'Akademi Memandu Setia', instructors: [{ id: 'i1', name: 'Rahim Abdullah', short: 'Rahim', classes: ['D', 'DA'], role: 'Instructor' }, { id: 'i2', name: 'Farah Hassan', short: 'Farah', classes: ['D', 'DA', 'B2', 'B Full'], role: 'Instructor' }], vehicles: [{ id: 'v1', name: 'Myvi · VDJ 218', licence: 'DA' }, { id: 'v2', name: 'Axia · BKL 904', licence: 'D' }, { id: 'v3', name: 'Bezza · VDR 612', licence: 'DA' }, { id: 'v4', name: 'Honda EX5 · BJK 88', licence: 'B2' }], learners, lessons: [lesson('l1', 's1', 'KPP02', '09:00', 90, 'v1'), lesson('l2', 's2', 'KPP03', '11:00', 120, 'v2'), lesson('l3', 's3', 'KPP02', '14:00', 90, 'v1'), lesson('l4', 's4', 'KPP03', '16:00', 120, 'v3'), lesson('l5', 's6', 'KPP02', '09:00', 120, 'v4', 'scheduled', '2026-10-18', 'i2'), lesson('l6', 's1', 'KPP02', '09:00', 60, 'v1', 'submitted', '2026-10-17')], logs: [{ id: 'log1', lessonId: 'l6', learnerId: 's1', instructor: 'i1', stage: 'KPP02', minutes: 60, skills: ['Parallel parking', 'Pre-drive checks'], rating: 'Developing', note: 'Better mirror checks. Repeat reverse parking next session.', status: 'pending', submittedAt: now - 20 * 3600000, confirmBy: now + 28 * 3600000 }], blocks: [], messages: [], audit: [], paymentEvents: [], releases: [], settings: { dailyCap: 240, autoConfirm: true, fullPaymentEnabled: false } };
  }
  function progress(state, p, stage) { return (p.baseline[stage] || 0) + state.logs.filter(l => l.learnerId === p.id && l.stage === stage && l.status === 'confirmed').reduce((n, l) => n + l.minutes, 0); }
  function committed(state, p, stage, exclude) {
    const booked = state.lessons.filter(l => l.id !== exclude && l.learnerId === p.id && l.stage === stage && ['scheduled', 'checked-in', 'submitted'].includes(l.status)).reduce((n, l) => n + l.duration, 0);
    return progress(state, p, stage) + booked;
  }
  function canTeach(state, p, stage, day = dayOf(state.now)) {
    if (p.status !== 'active') return 'Booking is not active. Ask the school office to review it.';
    if (p.payments[paymentIndex(p, stage)]?.status !== 'paid') return 'Stage payment is outstanding. Ask the school office to follow up.';
    if (!p.registered) return 'School registration with mySIKAP is not yet recorded.';
    if (stage === 'KPP01') return '';
    if (p.theory !== 'passed') return 'The theory test must be passed first.';
    if (!p.ldlIssue || !p.ldlExpiry || p.ldlIssue > day || p.ldlExpiry < day) return 'A valid LDL is required on the lesson date.';
    const circuit = p.entitlement.KPP02;
    if (['KPP03', 'QTI', 'JPJ'].includes(stage) && progress(state, p, 'KPP02') < circuit) return 'Finish and confirm the required circuit training first.';
    if (['QTI', 'JPJ'].includes(stage) && progress(state, p, 'KPP03') < p.entitlement.KPP03) return 'Finish and confirm the required road training first.';
    if (stage === 'JPJ' && (!p.qti || !p.ready)) return 'QTI pass and instructor readiness are required.';
    if (stage === 'JPJ' && day < monthAfter(p.ldlIssue)) return 'LDL has not reached one calendar month.';
    return '';
  }
  function monthAfter(day) {
    const [y, m, d] = day.split('-').map(Number), next = new Date(Date.UTC(y, m, 1));
    const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(d, last)); return next.toISOString().slice(0, 10);
  }
  function scope(actor, p) { assert(actor && ['instructor', 'admin', 'simulator'].includes(actor.role), 'Choose a demo role.'); assert(actor.role !== 'instructor' || p.instructor === actor.id, 'This learner is assigned to another instructor.'); }
  function admin(actor) { assert(actor.role === 'admin' || actor.role === 'simulator', 'Only the school office can do this.'); }
  function audit(state, actor, action, target, detail) { state.audit.unshift({ id: uid('event'), at: state.now, actor: actor.role === 'simulator' ? 'Demo simulator' : actor.name, action, target, detail }); }
  function notify(state, learnerId, title, body) { state.messages.unshift({ id: uid('message'), learnerId, title, body, at: state.now, status: 'draft' }); }
  function assertSchedule(state, actor, input, exclude) {
    const p = person(state, input.learnerId); scope(actor, p);
    assert(STAGES.includes(input.stage), 'Choose a lesson stage.');
    assert(/^\d{4}-\d{2}-\d{2}$/.test(input.day) && dayOf(date(input.day)) === input.day, 'Choose a valid date.');
    assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time), 'Choose a valid start time.');
    const start = date(input.day, input.time), end = start + input.duration * 60000;
    assert(start >= state.now, 'Choose a time after the demo clock.');
    assert(Number.isInteger(input.duration) && input.duration >= 30 && input.duration <= 360, 'Duration must be 30–360 whole minutes.');
    assert(input.time >= (state.settings.open || '08:00') && end <= date(input.day, state.settings.close || '18:00'), 'The lesson must fit within the configured school hours.');
    const reason = canTeach(state, p, input.stage, input.day); assert(!reason, reason);
    const instructor = state.instructors.find(i => i.id === input.instructor);
    assert(instructor && instructor.active !== false && instructor.classes.includes(p.licence), 'Choose an instructor qualified for this licence.');
    assert(actor.role !== 'instructor' || input.instructor === actor.id, 'You can only schedule your own lessons.');
    const vehicle = state.vehicles.find(v => v.id === input.vehicle);
    assert(input.stage === 'KPP01' || vehicle?.active !== false && vehicle?.licence === p.licence, 'Choose a vehicle matching the learner licence.');
    const overlaps = l => date(l.day, l.time) < end && date(l.day, l.time) + l.duration * 60000 > start;
    assert(!state.lessons.some(l => l.id !== exclude && !['cancelled', 'no-show'].includes(l.status) && overlaps(l) && (l.instructor === input.instructor || l.vehicle === input.vehicle || l.learnerId === input.learnerId)), 'Time conflict: learner, instructor or vehicle is already booked.');
    assert(!state.blocks.some(b => b.instructor === input.instructor && overlaps(b)), 'The instructor has marked this time unavailable.');
    const daily = state.lessons.filter(l => l.id !== exclude && l.learnerId === p.id && l.day === input.day && !['cancelled', 'no-show'].includes(l.status)).reduce((n, l) => n + l.duration, 0);
    assert(input.stage === 'KPP01' || daily + input.duration <= state.settings.dailyCap, 'This exceeds the demo limit of 4 practical hours per learner per day.');
    if (['KPP02', 'KPP03'].includes(input.stage)) assert(committed(state, p, input.stage, exclude) + input.duration <= p.entitlement[input.stage], 'Not enough unbooked training minutes. Ask the office about an extra-hours order.');
    return p;
  }
  function confirmLog(state, log) {
    if (log.status !== 'pending') return false;
    log.status = 'confirmed'; log.confirmedAt = state.now;
    const l = state.lessons.find(x => x.id === log.lessonId); l.status = 'completed';
    const p = person(state, log.learnerId);
    if (log.stage === 'KPP02' && progress(state, p, 'KPP02') >= p.entitlement.KPP02) {
      p.stage = 'KPP03'; const payment = p.payments[paymentIndex(p, 'KPP03')];
      if (payment.status === 'locked') { payment.status = 'due'; notify(state, p.id, 'Next stage payment', 'Your circuit training is complete. Your next payment is ready.'); }
    }
    if (log.stage === 'KPP03' && progress(state, p, 'KPP03') >= p.entitlement.KPP03) p.stage = 'QTI';
    if (log.stage === 'KPP01') p.stage = 'Theory test';
    return true;
  }
  function duePayment(state, p, index) {
    if (p.payments[index].status === 'locked') { p.payments[index].status = 'due'; notify(state, p.id, 'Payment ready', 'Your next stage is ready for payment.'); }
  }
  function dispatch(previous, actor, command, payload = {}) {
    const state = clone(previous); let target = payload.learnerId || payload.lessonId || 'school'; let detail = '';
    if (command === 'schedule' || command === 'reschedule') {
      const old = command === 'reschedule' ? state.lessons.find(l => l.id === payload.id) : null;
      if (command === 'reschedule') assert(old && old.status === 'scheduled', 'Only a scheduled lesson can be moved.');
      if (old) assert(old.learnerId === payload.learnerId, 'Rescheduling cannot change the learner.');
      assertSchedule(state, actor, payload, old?.id);
      const l = { ...payload, id: old?.id || uid('lesson'), status: 'scheduled', schoolId: 'demo', token: old?.token || uid('checkin'), location: payload.stage === 'KPP03' ? 'Road route • Gate B' : 'Practice circuit • Bay 2' };
      if (old) state.lessons[state.lessons.indexOf(old)] = l; else state.lessons.push(l);
      target = l.id; detail = `${l.stage} · ${l.day} ${l.time}`; notify(state, l.learnerId, old ? 'Lesson rescheduled' : 'Lesson booked', detail);
    } else if (['checkin', 'cancel', 'no-show', 'submit-log'].includes(command)) {
      const l = state.lessons.find(x => x.id === payload.lessonId); assert(l, 'Lesson not found.'); const p = person(state, l.learnerId); scope(actor, p);
      assert(actor.role !== 'instructor' || l.instructor === actor.id, 'This is another instructor’s lesson.');
      if (command === 'checkin') {
        assert(l.status === 'scheduled', 'This lesson has already been checked in or closed.');
        const reason = canTeach(state, p, l.stage, l.day); assert(!reason, reason);
        assert(state.now >= date(l.day, l.time) - 30 * 60000 && state.now < date(l.day, l.time) + l.duration * 60000, 'Check-in opens 30 minutes before the lesson and closes at its end.');
        l.status = 'checked-in'; l.checkedAt = state.now; detail = 'Attendance recorded; training hours are not yet confirmed.';
      } else if (command === 'cancel' || command === 'no-show') {
        assert(['scheduled', 'checked-in'].includes(l.status), 'Only an open lesson can be cancelled or marked absent.');
        assert(typeof payload.reason === 'string' && payload.reason.trim().length >= 3, 'Please record a short reason.');
        if (command === 'no-show') { assert(l.status === 'scheduled', 'A checked-in learner cannot be marked no-show.'); assert(state.now >= date(l.day, l.time), 'Wait until the lesson starts before marking a no-show.'); }
        l.status = command === 'cancel' ? 'cancelled' : 'no-show'; l.reason = payload.reason.trim(); detail = l.reason;
        notify(state, p.id, command === 'cancel' ? 'Lesson cancelled' : 'Attendance follow-up', 'Please contact the school office to arrange your next lesson. No training minutes were added.');
      } else {
        assert(l.status === 'checked-in', 'Check the learner in before recording the lesson.');
        assert(state.now >= date(l.day, l.time) + l.duration * 60000, 'The scheduled lesson has not ended. Use the demo clock to move forward.');
        assert(Number.isInteger(payload.minutes) && payload.minutes > 0 && payload.minutes <= l.duration, 'Actual minutes must be greater than zero and no more than the booked duration.');
        assert(Array.isArray(payload.skills) && payload.skills.length && payload.skills.every(s => SKILLS[l.stage].includes(s)), 'Select at least one skill covered in this lesson.');
        assert(['Developing', 'Improving', 'Confident'].includes(payload.rating), 'Choose a confidence rating.');
        assert((payload.note || '').length <= 500, 'Keep the lesson note under 500 characters.');
        state.logs.unshift({ id: uid('log'), lessonId: l.id, learnerId: p.id, instructor: l.instructor, stage: l.stage, minutes: payload.minutes, skills: payload.skills, rating: payload.rating, note: payload.note || '', status: 'pending', submittedAt: state.now, confirmBy: state.now + 48 * 3600000 });
        l.status = 'submitted'; l.duration = payload.minutes; detail = `${payload.minutes} minutes submitted for learner confirmation.`;
        notify(state, p.id, 'Please confirm your lesson', `${l.stage} · ${payload.minutes} minutes. Confirm or report an issue within 24 hours.`);
      }
    } else if (['confirm-log', 'dispute-log'].includes(command)) {
      assert(actor.role === 'simulator', 'Learner confirmation is available in Demo lab, not to instructors.');
      const log = state.logs.find(x => x.id === payload.logId); assert(log && log.status === 'pending', 'This log is no longer awaiting confirmation.');
      target = log.learnerId;
      if (command === 'confirm-log') { confirmLog(state, log); detail = 'Learner confirmed training minutes.'; }
      else { assert(payload.reason?.trim().length >= 3, 'Describe the issue.'); log.status = 'disputed'; log.reason = payload.reason; state.lessons.find(l => l.id === log.lessonId).status = 'disputed'; detail = payload.reason; }
    } else if (['accept', 'decline'].includes(command)) {
      admin(actor); const p = person(state, payload.learnerId); assert(p.status === 'requested', 'This booking request is already handled.');
      assert(state.now < p.requestedAt + 24 * 3600000, 'This request has expired.');
      p.status = command === 'accept' ? 'awaiting-payment' : 'declined';
      if (command === 'accept') { p.acceptedAt = state.now; p.payBy = state.now + 72 * 3600000; duePayment(state, p, 0); notify(state, p.id, 'Booking accepted', 'Your first payment is due within 72 hours.'); }
      detail = command === 'accept' ? 'Accepted; first payment window is 72 hours.' : 'Declined; no payment was collected.';
    } else if (command === 'payment') {
      assert(actor.role === 'simulator', 'Only the demo gateway simulator can confirm payments.');
      const p = person(state, payload.learnerId); const pay = p.payments[payload.index]; assert(pay, 'Instalment not found.');
      if (state.paymentEvents.includes(payload.eventId)) return state;
      assert(typeof payload.eventId === 'string' && payload.eventId.length, 'Payment event ID is required.');
      assert(pay.status === 'due', 'Only a due instalment can receive payment.');
      assert(payload.amount === pay.amount, 'Payment amount must match the instalment exactly.');
      assert(p.status !== 'expired' && (!p.payBy || payload.index !== 0 || state.now < p.payBy), 'The payment window expired. Send the payment to the exceptions queue in production.');
      pay.status = 'paid'; pay.paidAt = state.now; state.paymentEvents.push(payload.eventId); p.status = 'active'; detail = 'Simulated verified payment; no real money moved.';
      notify(state, p.id, 'Payment received', 'Your stage is paid. The school can now arrange the eligible lessons.');
    } else if (command === 'milestone') {
      admin(actor); const p = person(state, payload.learnerId); assert(p.status === 'active', 'The booking must be active.');
      assert(p.payments[0].status === 'paid', 'First payment is required.');
      if (payload.kind === 'registered') { assert(!p.registered, 'Registration is already recorded.'); assert(payload.reference?.trim().length >= 3, 'Enter the school registration reference.'); p.registered = true; p.registrationRef = payload.reference.trim(); }
      else if (payload.kind === 'theory') { assert(p.registered && progress(state, p, 'KPP01') >= 360, 'Confirmed KPP01 attendance is required first.'); assert(['passed', 'failed'].includes(payload.result), 'Select the result.'); p.theory = payload.result; p.stage = payload.result === 'passed' ? 'LDL' : 'Theory test'; }
      else if (payload.kind === 'ldl') { assert(p.theory === 'passed', 'A theory pass is required.'); assert(payload.issue && payload.expiry && dayOf(date(payload.issue)) === payload.issue && dayOf(date(payload.expiry)) === payload.expiry && payload.issue <= dayOf(state.now) && payload.expiry > payload.issue, 'Enter valid LDL issue and expiry dates.'); p.ldlIssue = payload.issue; p.ldlExpiry = payload.expiry; p.stage = 'KPP02'; duePayment(state, p, 1); }
      else if (payload.kind === 'qti') { const reason = canTeach(state, p, 'QTI'); assert(!reason, reason); assert(state.logs.some(l => l.learnerId === p.id && l.stage === 'QTI' && l.status === 'confirmed'), 'A confirmed QTI session is required before recording its result.'); assert(['passed', 'failed'].includes(payload.result), 'Select the result.'); p.qti = payload.result === 'passed'; p.stage = p.qti ? 'JPJ' : 'QTI'; }
      else if (payload.kind === 'jpj') { const reason = canTeach(state, p, 'JPJ'); assert(!reason, reason); assert(payload.reference?.trim().length >= 3, 'Enter the official result reference.'); assert(['passed', 'failed'].includes(payload.result), 'Select the result.'); p.jpj = payload.result; if (p.jpj === 'passed') { p.status = 'completed'; p.stage = 'Completed'; } }
      else throw new Error('Unknown milestone.');
      detail = `Recorded ${payload.kind}${payload.result ? ': ' + payload.result : ''}.`;
    } else if (command === 'readiness') {
      const p = person(state, payload.learnerId); scope(actor, p);
      assert(p.qti && progress(state, p, 'KPP02') >= p.entitlement.KPP02 && progress(state, p, 'KPP03') >= p.entitlement.KPP03, 'Confirmed training hours and QTI pass are required.');
      p.ready = payload.ready === true; detail = p.ready ? 'Instructor marked ready for JPJ.' : 'More practice recommended.';
    } else if (command === 'note') {
      const p = person(state, payload.learnerId); scope(actor, p); assert(typeof payload.note === 'string' && payload.note.length <= 500, 'Note must be under 500 characters.'); p.note = payload.note; detail = 'Teaching note updated.';
    } else if (command === 'block') {
      assert(actor.role === 'instructor' || actor.role === 'admin', 'Choose a staff role.');
      const instructor = actor.role === 'instructor' ? actor.id : payload.instructor;
      assert(state.instructors.some(i => i.id === instructor), 'Choose an instructor.');
      assert(/^\d{4}-\d{2}-\d{2}$/.test(payload.day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(payload.time), 'Choose a valid date and time.');
      const start = date(payload.day, payload.time), end = start + payload.duration * 60000;
      assert(start >= state.now && Number.isInteger(payload.duration) && payload.duration >= 30 && payload.duration <= 600, 'Choose a future block of 30–600 minutes.');
      assert(!state.lessons.some(l => l.instructor === instructor && !['cancelled', 'no-show'].includes(l.status) && date(l.day, l.time) < end && date(l.day, l.time) + l.duration * 60000 > start), 'Move existing lessons before blocking this time.');
      state.blocks.push({ id: uid('block'), day: payload.day, time: payload.time, duration: payload.duration, instructor, reason: String(payload.reason || 'Unavailable').slice(0, 100) }); detail = 'Unavailable time added.';
    } else if (command === 'unblock') {
      const b = state.blocks.find(b => b.id === payload.id); assert(b && (actor.role === 'admin' || actor.id === b.instructor), 'Time block not found.'); state.blocks = state.blocks.filter(x => x.id !== b.id); detail = 'Time made available.';
    } else if (command === 'walkin') {
      admin(actor); assert(typeof payload.name === 'string' && payload.name.trim().length >= 2 && payload.name.length <= 80, 'Enter a learner name (2–80 characters).'); assert(['D', 'DA', 'B2', 'B Full'].includes(payload.licence), 'Choose a supported licence.');
      const assigned = state.instructors.find(i => i.id === payload.instructor); assert(assigned?.classes.includes(payload.licence), 'Choose a qualified instructor.');
      const p = { ...clone(state.learners.find(p => p.id === 's7') || seed().learners.find(p => p.id === 's7')), id: uid('learner'), name: payload.name.trim(), licence: payload.licence, instructor: payload.instructor, stage: 'KPP01', status: 'requested', requestedAt: state.now, registered: false, theory: 'pending', ldlIssue: '', ldlExpiry: '', note: '', baseline: { KPP01: 0, KPP02: 0, KPP03: 0 }, payments: plan(payload.licence).map(p => ({ ...p, status: 'locked' })), entitlement: { KPP02: ['B2', 'B Full'].includes(payload.licence) ? 570 : 330, KPP03: ['B2', 'B Full'].includes(payload.licence) ? 360 : 600, QTI: 30 } };
      delete p.payBy; delete p.acceptedAt; state.learners.push(p); target = p.id; detail = 'Walk-in booking request added.';
    } else if (command === 'clock') {
      assert(actor.role === 'simulator', 'Use the Demo lab to change time.'); assert(Number.isFinite(payload.now) && payload.now >= state.now, 'Demo clock can only move forward.'); state.now = payload.now;
      for (const p of state.learners) {
        if ((p.status === 'requested' && state.now >= p.requestedAt + 24 * 3600000) || (p.status === 'awaiting-payment' && state.now >= p.payBy)) { p.status = 'expired'; p.payments.forEach(pay => { if (pay.status === 'due') pay.status = 'expired'; }); notify(state, p.id, 'Booking expired', 'Please contact the school to make a new request.'); }
      }
      if (state.settings.autoConfirm) for (const log of state.logs) if (log.status === 'pending' && log.confirmBy <= state.now) { confirmLog(state, log); audit(state, actor, 'auto-confirm', log.learnerId, '48-hour confirmation window passed.'); }
      detail = 'Timed demo jobs processed. Disputed logs stay frozen.';
    } else throw new Error('Unknown action.');
    audit(state, actor, command, target, detail); state.revision++; return state;
  }
  function csv(rows) { return rows.map(row => row.map(value => { let s = String(value ?? ''); if (/^[=+@\-\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(',')).join('\r\n'); }
  function parseCSV(text) {
    assert(text.length <= 100000, 'CSV must be under 100 KB.'); const rows = []; let row = [], value = '', quoted = false;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') { if (quoted && text[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; } else if (c === ',' && !quoted) { row.push(value); value = ''; } else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(value); if (row.some(x => x.trim())) rows.push(row); row = []; value = ''; } else value += c; }
    assert(!quoted, 'CSV contains an unclosed quote.'); row.push(value); if (row.some(x => x.trim())) rows.push(row); return rows;
  }
  return { VERSION, STAGES, SKILLS, seed, clone, date, dayOf, addDays, uid, person, motor, plan, paymentIndex, progress, committed, canTeach, monthAfter, dispatch, csv, parseCSV };
});
