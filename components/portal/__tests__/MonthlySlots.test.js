import {render, screen, within} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MonthlySlots from "../MonthlySlots";
import {staffCopy} from "@/lib/portal/staffCopy";
import {interpolate} from "@/lib/SiteLanguageContext";

const mockApi = jest.fn();
jest.mock("@/lib/portal/StaffContext", () => ({
  useStaff: () => ({member:{schoolId:"school", role:"schoolAdmin"},callApi:mockApi}),
  useStaffCopy: () => ({language:"en",t:(key,vars={})=>interpolate(staffCopy.en[key],vars)}),
}));
const data = {
  month:"2027-01",
  months:[
    {month:"2027-01",slots:3,taken:2,booked:1,held:1,remaining:1,state:"open",revision:7},
    {month:"2027-02",slots:1,taken:1,booked:1,held:0,remaining:0,state:"full"},
    {month:"2027-03",slots:3,taken:0,booked:0,held:0,remaining:3,state:"open"},
    {month:"2027-04",slots:null,taken:0,booked:0,held:0,remaining:0,state:"notOpen"},
  ],
  bookings:[
    {id:"student",name:"Aina",status:"secured",payment:"slotPaid"},
    {id:"hold",name:"Amir",status:"held",payment:"slotAwaiting"},
  ],
};
beforeEach(()=>mockApi.mockReset().mockResolvedValue(data));

test("the minimum includes holds and a new increase requires a fresh confirmation", async () => {
  const user = userEvent.setup();
  render(<MonthlySlots/>);
  await user.click(await screen.findByRole("button",{name:"Edit allocation"}));
  const input = screen.getByRole("spinbutton");
  const save = screen.getByRole("button",{name:"Save allocation"});
  await user.clear(input);
  await user.type(input,"1");
  expect(save).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("active holds");
  await user.clear(input);
  await user.type(input,"4");
  expect(save).toBeDisabled();
  await user.click(screen.getByRole("checkbox"));
  expect(save).toBeEnabled();
  await user.type(input,"0");
  expect(save).toBeDisabled();
  await user.click(screen.getByRole("checkbox"));
  await user.click(save);
  expect(mockApi).toHaveBeenCalledWith("/api/portal/monthly-slots",{body:{
    action:"allocate", month:"2027-01", revision:7, slots:40, confirmed:true,
  }});
  expect(await screen.findByText("Allocation saved")).toBeInTheDocument();
});

test("only secured bookings can move, only to an open month after consent", async () => {
  const user = userEvent.setup();
  render(<MonthlySlots/>);
  await user.click(await screen.findByRole("button",{name:"Transfer"}));
  const drawer = within(screen.getByRole("dialog"));
  expect(drawer.getAllByRole("option")).toHaveLength(1);
  expect(drawer.getByRole("option")).toHaveTextContent("March 2027");
  const save = drawer.getByRole("button",{name:"Transfer"});
  expect(save).toBeDisabled();
  await user.click(drawer.getByRole("checkbox"));
  await user.click(save);
  expect(mockApi).toHaveBeenCalledWith("/api/portal/monthly-slots",{body:{
    action:"move", month:"2027-01", revision:7, id:"student", destination:"2027-03", confirmed:true,
  }});
});
