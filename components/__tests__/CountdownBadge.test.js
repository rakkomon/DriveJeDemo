import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import CountdownBadge from "../CountdownBadge";

beforeEach(() => window.localStorage.clear());

function renderBadge(props, initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <CountdownBadge {...props} />
    </LanguageProvider>
  );
}

test("renders the remaining days, hours, minutes, and seconds", () => {
  renderBadge({
    targetDate: new Date("2026-12-03T04:05:06Z"),
    now: new Date("2026-12-01T00:00:00Z"),
  });

  expect(screen.getByText("02")).toBeInTheDocument();
  expect(screen.getByText("04")).toBeInTheDocument();
  expect(screen.getByText("05")).toBeInTheDocument();
  expect(screen.getByText("06")).toBeInTheDocument();
  expect(screen.getByText("Days")).toBeInTheDocument();
  expect(screen.getByText("Hours")).toBeInTheDocument();
  expect(screen.getByText("Minutes")).toBeInTheDocument();
  expect(screen.getByText("Seconds")).toBeInTheDocument();
});

test("renders the Bahasa Malaysia unit labels when the language is bm", () => {
  renderBadge(
    {
      targetDate: new Date("2026-12-03T04:05:06Z"),
      now: new Date("2026-12-01T00:00:00Z"),
    },
    "bm"
  );

  expect(screen.getByText("Hari")).toBeInTheDocument();
  expect(screen.getByText("Jam")).toBeInTheDocument();
  expect(screen.getByText("Minit")).toBeInTheDocument();
  expect(screen.getByText("Saat")).toBeInTheDocument();
});

test("says what the countdown is counting down to, and where the app lands", () => {
  // The digits used to sit unlabelled next to the waitlist form, which read as an
  // offer timer rather than a launch date.
  renderBadge({
    targetDate: new Date("2026-12-03T04:05:06Z"),
    now: new Date("2026-12-01T00:00:00Z"),
  });

  expect(screen.getByText("DriveJe! launching in")).toBeInTheDocument();
  expect(screen.getByText("Coming to")).toBeInTheDocument();
  expect(screen.getByText("App Store")).toBeInTheDocument();
  expect(screen.getByText("Google Play")).toBeInTheDocument();
});

test("translates the launch explanation into Bahasa Melayu, keeping the store names", () => {
  renderBadge(
    {
      targetDate: new Date("2026-12-03T04:05:06Z"),
      now: new Date("2026-12-01T00:00:00Z"),
    },
    "bm"
  );

  expect(screen.getByText("DriveJe! akan dilancarkan dalam")).toBeInTheDocument();
  expect(screen.getByText("Akan tersedia di")).toBeInTheDocument();
  // Trademarks, so they stay as-is in both languages.
  expect(screen.getByText("App Store")).toBeInTheDocument();
  expect(screen.getByText("Google Play")).toBeInTheDocument();
});

test("exposes the countdown to assistive tech as one labelled group", () => {
  renderBadge({
    targetDate: new Date("2026-12-03T04:05:06Z"),
    now: new Date("2026-12-01T00:00:00Z"),
  });

  expect(
    screen.getByRole("group", {
      name: "DriveJe! launching in — Coming to App Store, Google Play",
    })
  ).toBeInTheDocument();
});
