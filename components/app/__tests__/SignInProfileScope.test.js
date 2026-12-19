import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SignIn from "../SignIn";
import SignInFinish from "../SignInFinish";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthTestProvider } from "@/lib/app/AuthContext";

const mockReplace = jest.fn();
const mockRouter = { replace: mockReplace };
jest.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
const originalFetch = global.fetch;
beforeEach(() => {
  mockReplace.mockClear();
  window.localStorage.clear();
  window.history.replaceState({}, "", "/app/sign-in");
  global.fetch = jest.fn();
});
afterEach(() => { global.fetch = originalFetch; window.history.replaceState({}, "", "/"); });
function show(auth, ui) {
  return render(<AppLanguageProvider initialLanguage="en"><AuthTestProvider value={auth}>{ui}</AuthTestProvider></AppLanguageProvider>);
}

test.each([null, "/app/schools/alpha/enrol?package=da"])("sign-in does not ask for a profile or phone, and preserves next=%s", async next => {
  if (next) window.history.replaceState({}, "", "/app/sign-in?next=" + encodeURIComponent(next));
  const getIdToken = jest.fn();
  show({ status: "signedIn", user: { uid: "learning-user", email: "learner@example.invalid", getIdToken }, profile: null }, <SignIn />);
  expect(screen.getByRole("link", { name: /account/i })).toHaveAttribute("href", "/app/profile");
  expect(screen.queryByRole("heading", { name: "Complete your learner profile" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Malaysian mobile number")).not.toBeInTheDocument();
  expect(document.querySelector("form")).toBeNull();
  expect(getIdToken).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalled();
  if (next) await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(next));
  else expect(mockReplace).not.toHaveBeenCalled();
});

test.each([
  [null, "/app/profile"],
  ["/app/schools/alpha/enrol?package=da", "/app/schools/alpha/enrol?package=da"],
  ["https://outside.invalid", "/app/profile"],
])("email-link completion goes directly to its safe destination: %s", async (next, destination) => {
  window.history.replaceState({}, "", "/app/sign-in/finish" + (next ? "?next=" + encodeURIComponent(next) : ""));
  const finishEmailLink = jest.fn().mockResolvedValue();
  show({ isEmailLink: () => true, finishEmailLink }, <SignInFinish />);
  fireEvent.change(await screen.findByLabelText("Email"), { target: { value: "learner@example.invalid" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(destination));
  expect(finishEmailLink).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText("Malaysian mobile number")).not.toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});
