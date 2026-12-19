import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import SchoolInterestForm from "../SchoolInterestForm";

function renderForm() {
  return render(
    <LanguageProvider initialLanguage="en">
      <SchoolInterestForm />
    </LanguageProvider>
  );
}

function fillForm() {
  fireEvent.change(screen.getByLabelText("School name"), {
    target: { value: "Excellence Driving Academy" },
  });
  fireEvent.change(screen.getByLabelText("Contact person"), {
    target: { value: "Ahmad Zaki" },
  });
  fireEvent.change(screen.getByLabelText("Phone"), {
    target: { value: "012-3456789" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ahmad@excellencedriving.my" },
  });
  fireEvent.change(screen.getByLabelText("City / area"), {
    target: { value: "Puchong" },
  });
}

beforeEach(() => {
  window.localStorage.clear();
  process.env.NEXT_PUBLIC_FORMSPREE_SCHOOL_ENDPOINT = "https://formspree.io/f/school123";
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test("renders school name, contact person, phone, email, and city fields", () => {
  renderForm();

  expect(screen.getByLabelText("School name")).toBeInTheDocument();
  expect(screen.getByLabelText("Contact person")).toBeInTheDocument();
  expect(screen.getByLabelText("Phone")).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByLabelText("City / area")).toBeInTheDocument();
});

test("submits form values to the school Formspree endpoint and shows a success message", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Register interest" }));

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Thanks — we'll be in touch")
  );

  expect(global.fetch).toHaveBeenCalledWith(
    "https://formspree.io/f/school123",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        schoolName: "Excellence Driving Academy",
        contactName: "Ahmad Zaki",
        phone: "012-3456789",
        email: "ahmad@excellencedriving.my",
        city: "Puchong",
      }),
    })
  );
});

test("shows an error message when the request fails", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Register interest" }));

  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong")
  );
});
