import {selectPackageVariant} from '../pilotBooking';
import {validateSetup,missingValues} from '../../server/commands/setup';
import {schedulingBlock,overlaps} from '../../server/scheduling';
import {paymentFact} from '../../server/paymentFacts';
test('B Full eligibility changes exactly on the tenth anniversary',()=>{
  const pkg={licenceClass:'BFULL',baseSen:130000,variants:[{condition:'holdsB2UnderTenYears',baseSen:90000,stages:[]}]},facts={hasMyKad:true,licencesHeld:['B2'],b2IssuedOn:'2016-11-16'};
  expect(selectPackageVariant(pkg,facts,new Date('2026-11-15')).baseSen).toBe(90000);
  expect(selectPackageVariant(pkg,facts,new Date('2026-11-16')).baseSen).toBe(130000);
  expect(selectPackageVariant(pkg,facts,new Date('2026-11-15T16:00:00Z')).baseSen).toBe(130000);
  expect(()=>selectPackageVariant(pkg,{...facts,b2IssuedOn:null})).toThrow();
});
test('all placeholder values become null, including nested arrays',()=>{
  expect(missingValues({a:'TO_CONFIRM: seats',b:[{c:'TO_CONFIRM'}]})).toEqual({value:{a:null,b:[{c:null}]},missing:['a','b[0].c']});
});
test('learner identity numbers cannot enter the general record',()=>{
  expect(()=>validateSetup('learners',{documentNumber:'sensitive'})).toThrow();
});
test('scheduling foundations reject missing policy, closures, retired cars and blocked time',()=>{
  const input={start:'2026-11-16T02:00:00Z',end:'2026-11-16T03:00:00Z',vehicle:{active:true},hours:{weekly:{mon:['08:00','16:00']},holidayPolicy:'Confirmed closures',closures:[],lessonMinutes:60},availability:{intervals:[{start:'2026-11-16T00:00:00Z',end:'2026-11-16T08:00:00Z'}],blocks:[]}};
  expect(schedulingBlock(input)).toBeNull();
  expect(schedulingBlock({...input,vehicle:{active:false}})).toBe('vehicleUnavailable');
  expect(schedulingBlock({...input,hours:{...input.hours,holidayPolicy:null}})).toBe('needsMetroAnswer');
  expect(schedulingBlock({...input,hours:{...input.hours,closures:['2026-11-16']}})).toBe('outsideHours');
  expect(schedulingBlock({...input,availability:{...input.availability,blocks:[{start:input.start,end:input.end}]}})).toBe('instructorUnavailable');
  expect(overlaps({start:input.start,end:input.end},{start:input.end,end:'2026-11-16T04:00:00Z'})).toBe(false);
});
test('payment analytics groundwork rejects arbitrary reasons and unverified sources',()=>{
  const value={entryId:'e',enrolmentId:'n',schoolId:'s',stageId:'first',amountSen:1000,kind:'recorded',source:'school_portal',occurredAt:new Date()};
  expect(paymentFact(value).currency).toBe('MYR');
  expect(()=>paymentFact({...value,source:'browser_success'})).toThrow();
  expect(()=>paymentFact({...value,kind:'reversed',sourceEntryId:'e',reasonCode:'free text'})).toThrow();
});
