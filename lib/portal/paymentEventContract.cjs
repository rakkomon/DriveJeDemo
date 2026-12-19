'use strict';

// Pure integration contract, NOT authentication or an HTTP endpoint.
// Invoke only AFTER producer/provider authentication and load expectedOrder server-side.
function validatePaymentEvent(input, expectedOrder) {
  const fail=code=>{const error=new Error(code);error.code=code;throw error;};
  const text=value=>typeof value==='string'&&value.length>0&&value.length<=200&&value.trim()===value;
  if(!input||!expectedOrder)fail('invalidEnvelope');
  if(input.schemaVersion!==1||input.source!=='driveje-beta'||input.type!=='PaymentConfirmed')fail('unsupportedEvent');
  if(!['emulator','staging','production'].includes(input.environment))fail('invalidEnvironment');
  for(const field of ['eventId','provider','transactionId','paymentId','schoolId','enrolmentId','packageSnapshotId'])if(!text(input[field]))fail('invalidIdentity');
  if(!['full','instalment'].includes(input.settlement))fail('invalidSettlement');
  if(input.settlement==='full'?input.stageId!==null:!text(input.stageId))fail('invalidStage');
  if(input.currency!=='MYR'||!Number.isSafeInteger(input.amountSen)||input.amountSen<=0)fail('invalidAmount');
  if(!Number.isSafeInteger(input.paymentRevision)||input.paymentRevision<1)fail('invalidRevision');
  if(typeof input.occurredAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(input.occurredAt)||!Number.isFinite(Date.parse(input.occurredAt))||new Date(input.occurredAt).toISOString()!==input.occurredAt)fail('invalidTimestamp');
  for(const field of ['environment','provider','paymentId','schoolId','enrolmentId','packageSnapshotId','settlement','stageId','currency','amountSen'])if(input[field]!==expectedOrder[field])fail('orderMismatch');
  // Return an allowlisted envelope. No learner contact details or browser-supplied flags pass through.
  const fields=['schemaVersion','source','type','environment','eventId','provider','transactionId','paymentId','schoolId','enrolmentId','packageSnapshotId','settlement','stageId','currency','amountSen','paymentRevision','occurredAt'];
  return Object.fromEntries(fields.map(field=>[field,input[field]]));
}

function paymentEventKeys(event){
  return {
    eventKey:JSON.stringify([event.environment,event.source,event.provider,event.eventId]),
    transactionKey:JSON.stringify([event.environment,event.provider,event.transactionId]),
    revisionKey:JSON.stringify([event.environment,event.paymentId,event.paymentRevision])
  };
}
module.exports={validatePaymentEvent,paymentEventKeys};
