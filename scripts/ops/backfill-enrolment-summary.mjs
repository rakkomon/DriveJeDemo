// Backfills enrolments/{id}.summary from registrations/{id} and enrolments/{id}/stageBalances.
//   node scripts/ops/backfill-enrolment-summary.mjs [--school <schoolId>]           dry run: counts only, no writes
//   node scripts/ops/backfill-enrolment-summary.mjs --apply [--school <schoolId>]   emulator or staging only, asks to confirm
// Production is a runbook step (docs/architecture/go-live-runbook.md), never this script.
// Each record is recomputed and written in its own transaction, so a concurrent command is never overwritten with
// stale values. Output is counts only: no identifiers, names or amounts.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {enrolmentSummary, usableSummary} from '../../lib/server/enrolmentSummary.js';
import {PROTECTED_PRODUCTION_PROJECT, firebaseTarget} from '../../lib/firebase/target.js';

const stable = v => v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v ?? null);
const same = (a, b) => stable(a) === stable(b);

export function assertBackfillTarget(env = process.env, apply = false) {
  const config = firebaseTarget(env);
  if (!apply) return config;
  if (!['emulator', 'staging'].includes(config.target) || config.projectId === PROTECTED_PRODUCTION_PROJECT) {
    throw Error('--apply is for the emulator and staging only. Production is a runbook step.');
  }
  return config;
}

export async function backfillEnrolmentSummary({db, apply = false, schoolId = null, now = new Date(), pageSize = 200}) {
  const counts = {scanned: 0, upToDate: 0, missing: 0, outdated: 0, written: 0};
  let last = null;
  for (;;) {
    let query = db.collection('enrolments');
    if (schoolId) query = query.where('schoolId', '==', schoolId);
    query = query.orderBy('__name__').limit(pageSize);
    if (last) query = query.startAfter(last);
    const page = await query.get();
    for (const doc of page.docs) {
      counts.scanned++;
      const changed = await db.runTransaction(async tx => {
        const saved = await tx.get(doc.ref), enrolment = saved.data();
        if (!enrolment) return null;
        const [registration, balances] = await Promise.all([tx.get(db.doc(`registrations/${doc.id}`)), tx.get(doc.ref.collection('stageBalances'))]);
        const summary = enrolmentSummary({enrolment, registrationStatus: registration.data()?.status || null,
          balances: balances.docs.map(b => ({id: b.id, receivedSen: b.data().receivedSen}))});
        const state = !usableSummary(enrolment) ? 'missing' : same(enrolment.summary, summary) ? 'upToDate' : 'outdated';
        if (apply && state !== 'upToDate') tx.update(doc.ref, {summary});
        return state;
      }, apply ? {} : {readOnly: true});
      if (!changed) continue;
      counts[changed]++;
      if (apply && changed !== 'upToDate') counts.written++;
    }
    if (page.size < pageSize) break;
    last = page.docs.at(-1);
  }
  if (apply && counts.written) {
    await db.collection('auditLog').doc().create({schoolId: schoolId || null, actorUid: 'operator', command: 'ops.backfill_enrolment_summary',
      scanned: counts.scanned, written: counts.written, at: now});
  }
  return counts;
}

async function main() {
  const args = process.argv.slice(2), apply = args.includes('--apply');
  const schoolIndex = args.indexOf('--school'), schoolId = schoolIndex === -1 ? null : args[schoolIndex + 1];
  if (schoolIndex !== -1 && !/^[A-Za-z0-9_-]{1,128}$/.test(schoolId || '')) throw Error('Use --school <schoolId>');
  if (args.some(a => a.startsWith('--') && !['--apply', '--school'].includes(a))) throw Error('Unknown option. Use [--apply] [--school <schoolId>].');
  const {operatorServices, confirmOperatorWrite} = await import('../portal-operator.mjs');
  const config = assertBackfillTarget(process.env, apply);
  if (config.target === 'production' || config.projectId === PROTECTED_PRODUCTION_PROJECT) throw Error('Production is a runbook step; this script does not run there.');
  if (apply) await confirmOperatorWrite();
  const {db} = operatorServices();
  const counts = await backfillEnrolmentSummary({db, apply, schoolId});
  console.log((apply ? 'Applied' : 'Dry run (no writes)') + ': ' + JSON.stringify(counts));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error('backfill-enrolment-summary: ' + error.message); process.exitCode = 1; });
}
