import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Account from "../Account";
import SignIn from "../SignIn";
import BookingHeader, { bookingSubItems } from "../BookingHeader";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthTestProvider } from "@/lib/app/AuthContext";

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn(), push: jest.fn() }), usePathname: () => "/app" }));

beforeEach(() => window.localStorage.clear());

function renderWith(auth, ui) {
  return render(
    <AppLanguageProvider initialLanguage="en">
      <AuthTestProvider value={auth}>{ui}</AuthTestProvider>
    </AppLanguageProvider>
  );
}

const signedOut = { status: "signedOut", user: null, profile: null };

test("the menu offers sign-in to guests and personal pages once signed in", () => {
  expect(bookingSubItems(false).map((item) => item.href)).toEqual(["/app", "/app/onboarding", "/app/sign-in"]);
  expect(bookingSubItems(true).map((item) => item.href)).toEqual([
    "/app",
    "/app/onboarding",
    "/app/enrolment",
    "/app/schedule",
    "/app/profile",
  ]);
});

test("the top bar avatar signs guests in and opens the account once signed in", () => {
  const { unmount } = renderWith(signedOut, <BookingHeader bookingOpen />);
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/app/sign-in");
  unmount();

  renderWith(
    { status: "signedIn", user: { email: "aisyah@example.com" }, profile: { fullName: "Nur Aisyah" } },
    <BookingHeader bookingOpen />
  );
  const avatar = screen.getByRole("link", { name: "My account" });
  expect(avatar).toHaveAttribute("href", "/app/profile");
  expect(avatar).toHaveTextContent("N");
});

test("sign-in rejects a malformed email before contacting Firebase", () => {
  const sendEmailLink = jest.fn();
  renderWith({ ...signedOut, sendEmailLink }, <SignIn />);

  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "not-an-email" } });
  fireEvent.click(screen.getByRole("button", { name: "Email me a link" }));

  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email address.");
  expect(sendEmailLink).not.toHaveBeenCalled();
});

test("sending a link tells the learner where to look", async () => {
  const sendEmailLink = jest.fn().mockResolvedValue();
  renderWith({ ...signedOut, sendEmailLink }, <SignIn />);

  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "aiman@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Email me a link" }));

  expect(await screen.findByRole("heading", { name: "Check your inbox" })).toBeInTheDocument();
  expect(sendEmailLink).toHaveBeenCalledWith("aiman@example.com", null);
  expect(screen.getByText(/aiman@example.com/)).toBeInTheDocument();
});

test("closing the Google window explains what happened", async () => {
  const signInWithGoogle = jest.fn().mockRejectedValue({ code: "auth/popup-closed-by-user" });
  renderWith({ ...signedOut, signInWithGoogle }, <SignIn />);

  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("The Google window closed");
});

test("a guest on the account page is pointed to sign-in", () => {
  renderWith(signedOut, <Account enrolmentState={{ status: "signedOut", enrolment: null }} />);
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/app/sign-in");
});

test("a signed-in learner can save their name and phone, and sees their match answers", async () => {
  const saveProfile = jest.fn().mockResolvedValue();
  renderWith(
    {
      status: "signedIn",
      user: { uid: "u1", email: "aiman@example.com" },
      profile: { fullName: "Aiman", prefs: { licenceClass: "DA", areas: ["Klang"] } },
      saveProfile,
      signOut: jest.fn(),
    },
    <Account enrolmentState={{ status: "none", enrolment: null }} />
  );

  expect(screen.getByText("aiman@example.com")).toBeInTheDocument();
  expect(screen.getByText("Car (auto), DA, Klang")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "012-345 6789" } });
  fireEvent.click(screen.getByRole("button", { name: "Save details" }));

  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith({ fullName: "Aiman", phone: "012-345 6789" }));
  expect(await screen.findByText("Saved")).toBeInTheDocument();
});

test("a quote request is checked, sent with the school and licence, and confirmed", async () => {
  const { default: QuoteRequest } = await import("../QuoteRequest");
  const send = jest.fn().mockResolvedValue();
  renderWith(signedOut, <QuoteRequest school={{ id: "metro-puchong", name: "Metro Driving Academy (Puchong)" }} send={send} />);

  fireEvent.click(screen.getByRole("button", { name: "Send request" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Add your name");
  expect(send).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Aiman" } });
  fireEvent.change(screen.getByLabelText("Phone or email"), { target: { value: "012-345 6789" } });
  fireEvent.change(screen.getByLabelText("Licence"), { target: { value: "DA" } });
  fireEvent.click(screen.getByRole("button", { name: "Send request" }));

  expect(await screen.findByRole("heading", { name: "Request sent" })).toBeInTheDocument();
  expect(send).toHaveBeenCalledWith({
    schoolId: "metro-puchong",
    name: "Aiman",
    contact: "012-345 6789",
    licenceClass: "DA",
    message: "",
    uid: null,
  });
});

test("saved schools are listed on My account", async () => {
  const { findSchool } = await import("@/lib/app/schools");
  renderWith(
    { status: "signedIn", user: { uid: "u1", email: "a@b.co" }, profile: { favourites: ["pmkk"] }, saveProfile: jest.fn(), signOut: jest.fn() },
    <Account enrolmentState={{ status: "none", enrolment: null }} schools={[findSchool("pmkk"), findSchool("molek")]} />
  );
  expect(screen.getByRole("link", { name: /Pusat Memandu Kenderaan Klang/ })).toHaveAttribute("href", "/app/schools/pmkk");
  expect(screen.queryByText("Molek Driving Academy")).not.toBeInTheDocument();
});
