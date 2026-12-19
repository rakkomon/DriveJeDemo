// Denormalised `summary` on enrolments/{id}, so list and overview screens do not read registrations/{id} and
// enrolments/{id}/stageBalances once per learner. Every command that changes a source value rewrites the whole
// summary in the same transaction, computed by `enrolmentSummary` from the records it has just read and is writing.
// `stageReceivedSen` (per payment stage) is needed by the Payments screen; it is not in the original field list.
const safe = v => (Number.isSafeInteger(v) ? v : 0);

export function enrolmentSummary({enrolment, registrationStatus = null, balances = []}) {
  const stages = Array.isArray(enrolment?.snapshot?.stages) ? enrolment.snapshot.stages : [];
  const stageReceivedSen = Object.fromEntries(balances.map(b => [b.id, b.receivedSen || 0]));
  return {
    registrationStatus: registrationStatus || null,
    receivedSen: balances.reduce((n, b) => n + safe(b.receivedSen), 0),
    totalSen: stages.reduce((n, s) => n + safe(s.amountSen), 0),
    paidStageCount: stages.filter(s => safe(s.amountSen) > 0 && safe(stageReceivedSen[s.id]) >= s.amountSen).length,
    firstStagePaid: Boolean(enrolment?.firstStagePaid),
    currentStage: enrolment?.currentStage || 'registered',
    intakeClassId: enrolment?.intakeId || null,
    ldlExpiresOn: enrolment?.ldl?.expiresOn || null,
    stageReceivedSen,
  };
}

// A summary is only trusted when it has the full shape; anything else is read the old way.
export function usableSummary(enrolment) {
  const s = enrolment?.summary;
  return Boolean(s) && typeof s === 'object' && Number.isSafeInteger(s.receivedSen) &&
    s.stageReceivedSen && typeof s.stageReceivedSen === 'object' && 'registrationStatus' in s ? s : null;
}

// Reads the source records for one enrolment inside a transaction (call before any write).
export async function readSummarySources(tx, db, enrolmentRef, {registration} = {}) {
  const [registrationSnap, balances] = await Promise.all([
    registration === undefined ? tx.get(db.doc(`registrations/${enrolmentRef.id}`)) : null,
    tx.get(enrolmentRef.collection('stageBalances')),
  ]);
  return {
    registrationStatus: registration === undefined ? registrationSnap.data()?.status || null : registration?.status || null,
    balances: balances.docs.map(d => ({id: d.id, receivedSen: d.data().receivedSen})),
  };
}

// The summary after this transaction's writes: enrolment fields patched, one balance replaced, a new registration status.
export function summaryAfter({enrolment, sources, patch = {}, registrationStatus, balance}) {
  const balances = balance ? [...sources.balances.filter(b => b.id !== balance.id), balance] : sources.balances;
  return enrolmentSummary({enrolment: {...enrolment, ...patch}, registrationStatus: registrationStatus === undefined ? sources.registrationStatus : registrationStatus, balances});
}

let missingWarned = 0;
// Records without a usable summary are read the old way; log how many (no identifiers or personal values).
export function logSummaryMissing(command, count) {
  if (count > 0 && (process.env.PERF_LOG === '1' || missingWarned++ < 20)) console.warn(`[perf] ${command} summaryMissing ${count}`);
}
