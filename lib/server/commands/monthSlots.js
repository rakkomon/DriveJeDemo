import {bookableMonths, isBookableMonth, monthState, slotsProblem, takesSlot} from '../../app/monthlySlots.js';
import {readStaffInTransaction} from './booking.js';
import {validId} from '../rules/staff.js';
import {requireValue} from '../errors.js';

const monthRef = (db, actor, month) => db.doc(`schools/${actor.schoolId}/months/${month}`);

export function describeMonth(month, data = {}, now) {
  const bookings = Object.entries(data.places || {})
    .filter(([, p]) => takesSlot({...p, slotStatus: p.status}, now))
    .map(([id, p]) => ({
      id, status: p.status,
      expiresAt: p.status === 'held' ? new Date(p.holdExpiresAt?.toDate?.() ?? p.holdExpiresAt).toISOString() : null,
    }));
  const booked = bookings.filter(b => b.status === 'secured').length;
  return {month, revision: data.revision ?? 0, booked, held: bookings.length - booked,
    ...monthState({slots: data.slots, taken: bookings.length}), bookings};
}

export async function listMonths({db, actor, selected, now = new Date()}) {
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const keys = bookableMonths(now);
    const docs = await tx.getAll(...keys.map(key => monthRef(db, actor, key)));
    const months = docs.map(doc => describeMonth(doc.id, doc.data(), now));
    const current = months.find(m => m.month === selected) || months[0];
    const bookings = [];
    if (selected && current.taken) {
      const records = await tx.getAll(...current.bookings.map(b => db.doc('enrolments/' + b.id)));
      for (const [index, doc] of records.entries()) {
        const e = doc.data(), b = current.bookings[index];
        requireValue(e?.schoolId === actor.schoolId && e.month === current.month, 'slotConflict', 409);
        bookings.push({...b, name: e.learner?.fullName || '—', licenceClass: e.licenceClass,
          payment: b.status === 'held' ? 'slotAwaiting' : e.firstStagePaid ? 'slotPaid' : 'slotReceipt'});
      }
      bookings.sort((a,b) => a.name.localeCompare(b.name));
    }
    return {months: months.map(({bookings, ...summary}) => summary), month: current.month, bookings};
  }, {readOnly: true});
}

export async function updateMonth({db, actor, payload, clock = () => new Date()}) {
  const {action, month, slots, revision, destination, id, confirmed} = payload;
  requireValue(['allocate','move'].includes(action), 'invalidRequest');
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const now = clock();
    requireValue(isBookableMonth(month, now), 'slotConflict', 409);
    const source = monthRef(db, actor, month);
    const data = (await tx.get(source)).data() || {};
    const state = describeMonth(month, data, now);
    requireValue(revision === state.revision, 'slotConflict', 409);
    const audit = {schoolId: actor.schoolId, actorUid: actor.uid, at: now, target: source.path,
      command: 'months.' + action, confirmed: confirmed === true};
    const changes = {month, revision: revision + 1, updatedAt: now};
    if (action === 'allocate') {
      const problem = slotsProblem(slots, state.taken);
      requireValue(!problem, problem);
      requireValue(state.slots !== null && slots <= state.slots || confirmed === true, 'slotConfirm');
      tx.set(source, {...changes, slots}, {merge: true});
      Object.assign(audit, {previousSlots: state.slots, slots});
    } else {
      requireValue(confirmed === true, 'slotConsent');
      requireValue(validId(id) && destination !== month && isBookableMonth(destination, now), 'invalidRequest');
      requireValue(state.bookings.some(b => b.id === id && b.status === 'secured'), 'slotConflict', 409);
      const target = monthRef(db, actor, destination);
      const enrolment = db.doc('enrolments/' + id);
      const [targetDoc, enrolmentDoc] = await tx.getAll(target, enrolment);
      const e = enrolmentDoc.data(), to = targetDoc.data();
      const next = describeMonth(destination, to, now);
      requireValue(next.remaining > 0 && !to.places?.[id], 'slotFull', 409);
      requireValue(e?.schoolId === actor.schoolId && e.month === month && e.slotStatus === 'secured', 'slotConflict', 409);
      const {[id]: place, ...remaining} = data.places;
      tx.update(source, {...changes, places: remaining});
      tx.update(target, {places: {...to.places, [id]: place}, revision: next.revision + 1, updatedAt: now});
      tx.update(enrolment, {month: destination, updatedAt: now});
      Object.assign(audit, {destination, enrolmentId: id});
    }
    tx.create(db.collection('auditLog').doc(), audit);
    return {month: action === 'allocate' ? month : destination};
  });
}
