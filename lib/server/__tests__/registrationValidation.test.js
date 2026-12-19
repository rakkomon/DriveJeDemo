import {validateRegistrationSchema,registrationCheck} from '../registrationValidation';
import {DEFAULT_REGISTRATION_FIELDS} from '../../app/registrationSchema';
const schema=validateRegistrationSchema({version:'one',noticeVersion:'notice-one',fields:DEFAULT_REGISTRATION_FIELDS});
const values={fullName:'Test Learner',documentType:'ic',documentNumber:'000101-10-1234',dateOfBirth:'2000-01-01',phone:'+60123456789',address:'Test address',postcode:'40150',state:'Selangor',language:'ms'};
test('IC cross-checks DOB, real calendar dates and minimum licence age',()=>{
  expect(registrationCheck(schema,values,'DA',new Date('2026-11-12')).complete).toBe(true);
  expect(registrationCheck(schema,{...values,dateOfBirth:'2000-01-02'},'DA').errors.dateOfBirth).toBe('identityMismatch');
  expect(registrationCheck(schema,{...values,dateOfBirth:'2000-02-31'},'DA').errors.dateOfBirth).toBe('invalid');
  expect(registrationCheck(schema,{...values,documentNumber:'000000-00-0000'},'DA').errors.documentNumber).toBe('invalid');
  const young={...values,dateOfBirth:'2010-11-12',documentNumber:'101112101234'};
  expect(registrationCheck(schema,young,'DA',new Date('2026-11-12')).errors.dateOfBirth).toBe('ageIneligible');
  expect(registrationCheck(schema,young,'B2',new Date('2026-11-12')).complete).toBe(true);
});
test('schema versions restrict fields and cannot remove core identity requirements',()=>{
  expect(()=>validateRegistrationSchema({version:'v',noticeVersion:'n',fields:[{id:'admin',required:true,exportColumn:'Admin'}]})).toThrow();
  expect(()=>registrationCheck(schema,{...values,schoolId:'other'},'DA')).toThrow();
  expect(registrationCheck(schema,{...values,documentType:'passport',documentNumber:'TEST12345'},'DA').complete).toBe(true);
});
