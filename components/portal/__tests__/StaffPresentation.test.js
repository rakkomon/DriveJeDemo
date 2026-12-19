import {render,screen,fireEvent,waitFor,within} from "@testing-library/react";
import StaffShell from "../StaffShell";
import StaffSignIn from "../StaffSignIn";
import StaffManagement from "../StaffManagement";
import {useStaff,useStaffCopy} from "@/lib/portal/StaffContext";
import {staffCopy} from "@/lib/portal/staffCopy";
jest.mock("@/lib/portal/StaffContext",()=>({useStaff:jest.fn(),useStaffCopy:jest.fn()}));
jest.mock("next/navigation",()=>({usePathname:()=>"/portal",useRouter:()=>({replace:jest.fn()})}));
let auth;
beforeEach(()=>{
  auth={status:"signedIn",configReady:true,user:{uid:"admin",email:"admin@example.invalid"},member:{schoolId:"s",schoolName:"School",role:"schoolAdmin",name:"Administrator"},signOut:jest.fn(),google:jest.fn(),sendLink:jest.fn()};
  useStaff.mockImplementation(()=>auth);useStaffCopy.mockReturnValue({language:"en",toggleLanguage:jest.fn(),t:(key)=>staffCopy.en[key]||staffCopy.en.error});
});
test("A01 active administrator gets the new sidebar order; Staff, Vehicles and the KPP01 list are not top-level",()=>{
  render(<StaffShell><p>Current screen</p></StaffShell>);
  const labels=within(screen.getByRole("navigation")).getAllByRole("link").map(l=>l.textContent.replace(/[^A-Za-z ]/g,"").trim());
  expect(labels).toEqual(["Overview","Monthly slots","Pipeline","Schedule","Learners","Payments","Export","Automations","Settings"]);
  expect(screen.getByRole("link",{name:/Payments/})).toHaveAttribute("href","/portal/payments");
  expect(screen.getByRole("link",{name:/Monthly slots/})).toHaveAttribute("href","/portal/monthly-slots");
  expect(screen.queryByRole("link",{name:/KPP01/})).not.toBeInTheDocument();
  expect(screen.queryByRole("link",{name:/Vehicles|Instructors|Staff/})).not.toBeInTheDocument();
  expect(screen.getByText("Current screen")).toBeInTheDocument();
});
test("the EN/BM toggle switches the language of the whole shell",()=>{
  const setLanguage=jest.fn();useStaffCopy.mockReturnValue({language:"en",setLanguage,toggleLanguage:jest.fn(),t:(key)=>staffCopy.en[key]||staffCopy.en.error});
  render(<StaffShell><p>x</p></StaffShell>);
  expect(screen.getByRole("button",{name:"EN"})).toHaveAttribute("aria-pressed","true");
  fireEvent.click(screen.getByRole("button",{name:"BM"}));expect(setLanguage).toHaveBeenCalledWith("bm");
});
test("Bahasa Malaysia shell shows only Bahasa Malaysia navigation",()=>{
  useStaffCopy.mockReturnValue({language:"bm",setLanguage:jest.fn(),toggleLanguage:jest.fn(),t:(key)=>staffCopy.bm[key]||staffCopy.bm.error});
  render(<StaffShell><p>x</p></StaffShell>);
  const labels=within(screen.getByRole("navigation")).getAllByRole("link").map(l=>l.textContent.replace(/[^A-Za-z ]/g,"").trim());
  expect(labels).toEqual(["Ikhtisar","Slot bulanan","Perkembangan","Jadual","Pelajar","Bayaran","Eksport","Automasi","Tetapan"]);
});
test("A02/I01 instructor shell does not expose admin navigation or controls",()=>{
  auth.member.role="instructor";render(<StaffShell><p>Instructor screen</p></StaffShell>);
  expect(screen.getByRole("link",{name:/Today/})).toBeInTheDocument();
  expect(screen.queryByText("Payments")).not.toBeInTheDocument();expect(screen.queryByText("Settings")).not.toBeInTheDocument();
});
test("learner or removed staff sees refusal and sign-out, without protected children",()=>{
  auth.status="notStaff";render(<StaffShell><p>Protected record</p></StaffShell>);
  expect(screen.getByRole("alert")).toHaveTextContent("Ask your school admin");
  expect(screen.queryByText("Protected record")).not.toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Sign out"}));expect(auth.signOut).toHaveBeenCalled();
});
test("A01/I01 email link sign-in reuses the invited email and has no password or simulator controls",async()=>{
  auth.user=null;render(<StaffSignIn invitePath="/portal/invite/token"/>);
  fireEvent.change(screen.getByLabelText("Email address"),{target:{value:"teacher@example.invalid"}});
  fireEvent.click(screen.getByRole("button",{name:"Email me a sign-in link"}));
  await waitFor(()=>expect(auth.sendLink).toHaveBeenCalledWith("teacher@example.invalid","/portal/invite/token"));
  expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/demo|simulator|sample|\btest\b/i);
});
test("A02 invitation form sends role and qualified classes and returns a real copyable link",async()=>{
  auth.callApi=jest.fn(async(path,options)=>options?.method==="GET"?{staff:[],invites:[],reassignment:[]}:{inviteUrl:"http://localhost/portal/invite/one-time-token"});
  render(<StaffManagement/>);
  fireEvent.click(await screen.findByRole("button",{name:"Invite staff"}));
  fireEvent.change(screen.getByLabelText("Email address"),{target:{value:"teacher@example.invalid"}});fireEvent.click(screen.getByLabelText("DA"));
  fireEvent.click(screen.getByRole("button",{name:"Create invitation"}));
  await waitFor(()=>expect(auth.callApi).toHaveBeenCalledWith("/api/portal/staff/invite",{body:{email:"teacher@example.invalid",role:"instructor",licenceClasses:["DA"]}}));
  expect(await screen.findByRole("button",{name:"Copy invite link"})).toBeInTheDocument();
});
test("A03 inactive instructors' learners are shown as needing reassignment",async()=>{
  auth.callApi=jest.fn(async()=>({staff:[],invites:[],reassignment:[{id:"e",name:"Learner requiring cover"}]}));
  render(<StaffManagement/>);expect(await screen.findByText("Learner requiring cover")).toBeInTheDocument();expect(screen.getByText("Learners needing reassignment")).toBeInTheDocument();
});


test("Google popup failures show an actionable reason and a safe code without leaking the SDK message",async()=>{
  auth.user=null;auth.status="signedOut";
  auth.google.mockRejectedValue(Object.assign(new Error("PRIVATE SDK payload must not render"),{code:"auth/popup-blocked"}));
  render(<StaffSignIn/>);fireEvent.click(screen.getByRole("button",{name:"Continue with Google"}));
  expect(await screen.findByText(/Your browser blocked the Google sign-in window/)).toBeInTheDocument();
  expect(screen.getByText(/auth\/popup-blocked/)).toBeInTheDocument();
  expect(screen.queryByText(/PRIVATE SDK payload/)).not.toBeInTheDocument();
  expect(screen.getByRole("button",{name:"Continue with Google"})).toBeEnabled();
});

test("email quota refusal is not presented as a successful send",async()=>{
  auth.user=null;auth.status="signedOut";
  auth.sendLink.mockRejectedValue(Object.assign(new Error("SDK private data"),{code:"auth/quota-exceeded"}));
  render(<StaffSignIn/>);fireEvent.change(screen.getByLabelText("Email address"),{target:{value:"teacher@example.invalid"}});
  fireEvent.click(screen.getByRole("button",{name:"Email me a sign-in link"}));
  expect(await screen.findByText(/email sending quota has been reached/)).toBeInTheDocument();
  expect(screen.queryByText(/Check your email for a sign-in link/)).not.toBeInTheDocument();
});

test("a successful Google identity with a failed backend membership check shows the server failure on sign-in",()=>{
  auth.status="error";auth.member=null;auth.errorKey="serviceUnavailable";
  render(<StaffSignIn/>);expect(screen.getByRole("alert")).toHaveTextContent("school service is temporarily unavailable");
});

test('school selector offers only returned memberships and triggers a context reset',()=>{auth.member.schools=[{schoolId:'s',name:'School'},{schoolId:'second',name:'Other school'}];auth.switchSchool=jest.fn();render(<StaffShell><p>Current screen</p></StaffShell>);fireEvent.change(screen.getByRole('combobox',{name:'Switch school'}),{target:{value:'second'}});expect(auth.switchSchool).toHaveBeenCalledWith('second');});
