import {requireValue} from './errors.js';
import {validId} from './rules/staff.js';
// Week-3 payment transactions will persist this fact with the append-only ledger
// entry. No payment writer or dashboard is enabled by this groundwork.
export function paymentFact({entryId,enrolmentId,schoolId,stageId,amountSen,kind,sourceEntryId=null,source,reasonCode=null,occurredAt}) {
  requireValue([entryId,enrolmentId,schoolId,stageId].every(validId),'invalidRequest');
  requireValue(Number.isSafeInteger(amountSen)&&amountSen>0&&['recorded','reversed'].includes(kind),'invalidRequest');
  requireValue(['school_portal','verified_payment_webhook'].includes(source),'invalidRequest');
  requireValue(occurredAt instanceof Date&&Number.isFinite(+occurredAt),'invalidRequest');
  requireValue(kind==='recorded'?sourceEntryId===null&&reasonCode===null:validId(sourceEntryId)&&['duplicate_payment','incorrect_amount','refund_approved'].includes(reasonCode),'invalidRequest');
  return {schemaVersion:2,entryId,enrolmentId,schoolId,stageId,amountSen,currency:'MYR',kind,sourceEntryId,source,reasonCode,occurredAt};
}
