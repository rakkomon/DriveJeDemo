import {render,screen,waitFor,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SetupWorkspace,{rmToSen,senToRm} from '../SetupWorkspace';
import {staffCopy} from '@/lib/portal/staffCopy';
import {interpolate} from '@/lib/SiteLanguageContext';
const mockCall=jest.fn();let mockRole='schoolAdmin',mockLanguage='en';
jest.mock('@/lib/portal/StaffContext',()=>({useStaff:()=>({status:'signedIn',member:{role:mockRole,schoolId:'alpha'},callApi:mockCall}),useStaffCopy:()=>({language:mockLanguage,t:(key,vars={})=>interpolate(staffCopy[mockLanguage][key]||staffCopy[mockLanguage].error,vars)})}));
beforeEach(()=>{mockRole='schoolAdmin';mockLanguage='en';mockCall.mockReset();mockCall.mockResolvedValue({records:[],nextCursor:null});Object.defineProperty(global.crypto,'randomUUID',{configurable:true,value:()=> 'test-setup-key-0001'});});
test('money is typed in ringgit and stored as integer sen',()=>{expect(rmToSen('3500')).toBe(350000);expect(rmToSen('1260.50')).toBe(126050);expect(rmToSen('')).toBeNull();expect(rmToSen('-1')).toBeNull();expect(senToRm(378000)).toBe('3780');});
test('single-school profile screen saves an explicit unknown test centre through the scoped API with no ID field',async()=>{
  render(<SetupWorkspace kind="profile"/>);
  await screen.findByRole('button',{name:'Save'});
  expect(screen.queryByLabelText(/Record ID/)).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('School name'),'Subang');
  await userEvent.type(screen.getByLabelText('Address'),'Confirmed address');
  await userEvent.click(screen.getByRole('button',{name:'Save'}));
  await waitFor(()=>expect(mockCall).toHaveBeenCalledWith('/api/portal/setup',expect.objectContaining({body:expect.objectContaining({kind:'profile',id:'school',revision:0,data:expect.objectContaining({testCentre:''})})})));
});
test('a new vehicle is saved without an ID: the server generates it',async()=>{
  render(<SetupWorkspace kind="vehicles"/>);
  await userEvent.click((await screen.findAllByRole('button',{name:'Add vehicle'}))[0]);
  const dialog=screen.getByRole('dialog');
  expect(within(dialog).queryByLabelText(/Record ID/)).not.toBeInTheDocument();
  expect(within(dialog).getByLabelText(/^ID/)).toHaveAttribute('readonly');
  await userEvent.type(within(dialog).getByLabelText('Registration plate'),'WXY 1234');
  await userEvent.type(within(dialog).getByLabelText('Vehicle model'),'Axia');
  await userEvent.selectOptions(within(dialog).getByLabelText('Active (No retires the vehicle)'),'true');
  await userEvent.click(within(dialog).getByRole('button',{name:'Save'}));
  await waitFor(()=>{const call=mockCall.mock.calls.find(c=>c[1].body?.kind==='vehicles');expect(call[1].body).not.toHaveProperty('id');expect(call[1].body.revision).toBe(0);});
});
test('the vehicle list shows the generated ID as a label, never as an input',async()=>{
  mockCall.mockResolvedValue({records:[{id:'vh-0001',registration:'WXY 1234',model:'Axia',licenceClasses:['DA'],active:true,revision:1,missingFields:[]}],nextCursor:null});
  render(<SetupWorkspace kind="vehicles"/>);
  expect(await screen.findByText('vh-0001')).toBeInTheDocument();
  expect(screen.queryByRole('textbox',{name:/ID/})).not.toBeInTheDocument();
});
test('availability picks an instructor by name, not by typing a UID',async()=>{
  mockCall.mockImplementation(async path=>path.startsWith('/api/portal/staff')?{staff:[{id:'u1',name:'Amir Hakim',role:'instructor',active:true},{id:'u2',name:'Sofia Noor',role:'schoolAdmin',active:true}]}:{records:[],nextCursor:null});
  render(<SetupWorkspace kind="availability"/>);
  await userEvent.click((await screen.findAllByRole('button',{name:'Add availability'}))[0]);
  const select=within(screen.getByRole('dialog')).getByLabelText('Instructor');
  expect(select.tagName).toBe('SELECT');
  await waitFor(()=>expect(within(select).getByRole('option',{name:'Amir Hakim'})).toBeInTheDocument());
  expect(within(select).queryByRole('option',{name:'Sofia Noor'})).not.toBeInTheDocument();
});
test('Bahasa Malaysia shows only Bahasa Malaysia',async()=>{mockLanguage='bm';render(<SetupWorkspace kind="vehicles"/>);expect((await screen.findAllByRole('button',{name:'Tambah kenderaan'})).length).toBeGreaterThan(0);expect(document.body.textContent).not.toMatch(/Add vehicle|Refresh|Needs Metro/);});
test('instructors cannot load school setup',()=>{mockRole='instructor';render(<SetupWorkspace kind="vehicles"/>);expect(screen.getByRole('alert')).toHaveTextContent('Only a school administrator');expect(mockCall).not.toHaveBeenCalled();});
test('a failed load shows an error with a retry button, not an empty page',async()=>{mockCall.mockRejectedValue(new Error('offline'));render(<SetupWorkspace kind="vehicles"/>);expect(await screen.findByRole('alert')).toHaveTextContent('Could not load records.');expect(screen.getByRole('button',{name:'Try again'})).toBeInTheDocument();});
