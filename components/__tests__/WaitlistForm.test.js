import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import WaitlistForm from "../WaitlistForm";

function renderForm() {
  return render(
    <LanguageProvider initialLanguage="en">
      <WaitlistForm />
    </LanguageProvider>
  );
}

function fillForm() {
  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "Ada Lovelace" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ada@example.com" },
  });
  fireEvent.change(screen.getByLabelText("City / area"), {
    target: { value: "Petaling Jaya" },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT = "https://formspree.io/f/test123";
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test("renders name, email, and city fields", () => {
  renderForm();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByLabelText("City / area")).toBeInTheDocument();
});

test("submits form values to the Formspree endpoint and shows a success message", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Join the waitlist" }));

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("You're on the list!")
  );

  expect(global.fetch).toHaveBeenCalledWith(
    "https://formspree.io/f/test123",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        name: "Ada Lovelace",
        email: "ada@example.com",
        city: "Petaling Jaya",
      }),
    })
  );
});

test("shows an error message when the request fails", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Join the waitlist" }));

  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong")
  );
});
