import {render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {LearnerRegistration,OfficeRegistration} from '../RegistrationWorkspace';
import {DEFAULT_REGISTRATION_FIELDS} from '@/lib/app/registrationSchema';
import {staffCopy} from '@/lib/portal/staffCopy';
import {interpolate} from '@/lib/SiteLanguageContext';
let mockLanguage='en';
const mockUser={uid:'learner',getIdToken:async()=> 'local-token'};
const mockApi=jest.fn();
jest.mock('@/lib/app/AuthContext',()=>({useAuth:()=>({status:'signedIn',user:mockUser})}));
jest.mock('@/lib/portal/StaffContext',()=>({useStaff:()=>({status:'signedIn',member:{schoolId:'school',role:'schoolAdmin'},callApi:mockApi}),useStaffCopy:()=>({language:mockLanguage,t:(key,vars={})=>interpolate(staffCopy[mockLanguage][key]||staffCopy[mockLanguage].error,vars)})}));
const record={schema:{version:'one',noticeVersion:'notice-one',fields:DEFAULT_REGISTRATION_FIELDS},status:'not_started',revision:0,missingFieldIds:[],presentFields:['documentNumber']};
beforeEach(()=>{mockLanguage='en';global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>record});mockApi.mockResolvedValue(record);});
test('learner progresses through four steps without exposing saved identity',async()=>{
  render(<LearnerRegistration id="one"/>);
  await screen.findByText(/1 \/ 4/);
  expect(screen.getByLabelText(/IC \/ passport number/)).toHaveValue('');
  for(let i=0;i<3;i++)await userEvent.click(screen.getByRole('button',{name:'Next'}));
  expect(screen.getByText(/4 \/ 4/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Submit'})).toBeDisabled();
});
test('office verification requires reason and reveal is explicit',async()=>{
  render(<OfficeRegistration id="one"/>);
  expect(await screen.findByRole('button',{name:'Reveal (audited)'})).toBeInTheDocument();
  expect(screen.getByLabelText('Reason')).toHaveValue('learner_correction');
  expect(screen.getByLabelText(/IC \/ passport number/)).toHaveValue('');
});

test('the office form shows one language at a time',async()=>{
  mockLanguage='bm';
  render(<OfficeRegistration id="one"/>);
  expect(await screen.findByRole('button',{name:'Papar (diaudit)'})).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Reveal/})).not.toBeInTheDocument();
  expect(screen.getByLabelText('Sebab')).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Reveal|Reason|Save draft/);
});

test('the office picks a WhatsApp template and the request carries only the learner ID and template ID',async()=>{

  render(<OfficeRegistration id="one"/>);
  const select=await screen.findByLabelText(/^WhatsApp message/);
  expect([...select.options].map(o=>o.value)).toEqual(['bookingAccepted','finishRegistration','stagePayable','kpp01Reminder']);
  expect(select).toHaveValue('finishRegistration');
  await userEvent.selectOptions(select,'kpp01Reminder');
  mockApi.mockResolvedValueOnce({url:'https://wa.me/60100000001?text=x',templateId:'kpp01Reminder'});
  await userEvent.click(screen.getByRole('button',{name:'Send on WhatsApp'}));
  expect(mockApi).toHaveBeenLastCalledWith('/api/portal/registration',expect.objectContaining({body:{id:'one',action:'nudge',template:'kpp01Reminder'}}));

});
test('a template that does not apply says so, in BM too',async()=>{
  mockLanguage='bm';render(<OfficeRegistration id="one"/>);
  await screen.findByLabelText(/^Mesej WhatsApp/);
  mockApi.mockRejectedValueOnce(new Error('templateUnavailable'));
  await userEvent.click(screen.getByRole('button',{name:'Hantar melalui WhatsApp'}));
  expect(await screen.findByText('Mesej ini tidak berkaitan dengan pelajar ini buat masa ini.')).toBeInTheDocument();
});

const learnerCopy=/Registration is not available yet|Pendaftaran belum tersedia/;
test('staff never see learner copy: a request not yet accepted links to monthly slots',async()=>{
  mockApi.mockResolvedValue({id:'one',pending:'awaitingAcceptance',bookingId:'booking-1',licenceClass:'DA'});
  render(<OfficeRegistration id="one"/>);
  expect(await screen.findByText('No monthly booking')).toBeInTheDocument();
  expect(screen.getByRole('link',{name:'Manage slots'})).toHaveAttribute('href','/portal/monthly-slots');
  expect(document.body.textContent).not.toMatch(learnerCopy);
  expect(screen.queryByRole('button',{name:'Verify registration'})).not.toBeInTheDocument();
});
test('a declined request and a failed read use staff words, in BM too',async()=>{
  mockApi.mockResolvedValue({id:'one',pending:'declined',bookingId:'booking-2'});
  const {unmount}=render(<OfficeRegistration id="one"/>);
  expect(await screen.findByText('Request declined')).toBeInTheDocument();
  expect(screen.getByRole('link',{name:'Manage slots'})).toHaveAttribute('href','/portal/monthly-slots');
  unmount();mockApi.mockRejectedValue(new Error('registrationUnavailable'));
  const second=render(<OfficeRegistration id="one"/>);
  expect(await screen.findByText(/This registration could not be opened/)).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(learnerCopy);
  second.unmount();mockLanguage='bm';render(<OfficeRegistration id="one"/>);
  expect(await screen.findByText(/Pendaftaran ini tidak dapat dibuka/)).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(learnerCopy);
});
test('a completed learner opens with fields, Verify and the WhatsApp picker, marked read-only',async()=>{
  mockApi.mockResolvedValue({...record,status:'verified',completed:true});
  render(<OfficeRegistration id="one"/>);
  expect(await screen.findByText(/has completed the course/)).toBeInTheDocument();
  expect(screen.getByLabelText(/IC \/ passport number/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^WhatsApp message/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Verify registration'})).toBeInTheDocument();
});
test('the learner page keeps the learner message',async()=>{
  global.fetch=jest.fn().mockResolvedValue({ok:false,json:async()=>({error:'registrationUnavailable'})});
  render(<LearnerRegistration id="one"/>);
  expect(await screen.findByText(learnerCopy)).toBeInTheDocument();
});
