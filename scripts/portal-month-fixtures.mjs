import {assertLocalTarget} from './portal-local-fixtures.mjs';
import {bookableMonths, holdExpiresAt} from '../lib/app/monthlySlots.js';

// Example allocations only. Do not infer a start month from a real legacy request.
export async function seedMonthlySlots(db, now = new Date()) {
  assertLocalTarget();
  const schoolId = 'metro-puchong';
  const months = bookableMonths(now);
  const collection = db.collection('schools/' + schoolId + '/months');
  if (!(await collection.limit(1).get()).empty) return;
  const records = await db.collection('enrolments').where('schoolId','==',schoolId).get();
  const batch = db.batch();
  const places = [{}, {}, {}, {}];
  let count = 0, holds = 0;
  for (const doc of records.docs) {
    const e = doc.data();
    if (e.status === 'completed' || e.status === 'declined') continue;
    const held = e.status === 'awaitingSchool';
    if (held && ++holds > 2) continue;
    const index = held ? 1 : [0, 0, 1, 2][count++ % 4];
    const status = held ? 'held' : 'secured';
    const expiry = held ? {holdExpiresAt: holdExpiresAt(now)} : {};
    places[index][doc.id] = {status, ...expiry};
    batch.update(doc.ref, {month: months[index], slotStatus: status, ...expiry});
  }
  places.forEach((entries, index) => batch.create(collection.doc(months[index]), {
    month: months[index], slots: Object.keys(entries).length + [4, 0, 10, 20][index],
    revision: 1, places: entries, updatedAt: now,
  }));
  await batch.commit();
}
