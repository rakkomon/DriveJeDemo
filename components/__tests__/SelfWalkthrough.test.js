import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LanguageProvider } from "@/lib/LanguageContext";
import SelfWalkthrough, { BEAT_MS } from "../SelfWalkthrough";

function renderWalkthrough() {
  return render(
    <LanguageProvider initialLanguage="en">
      <SelfWalkthrough />
    </LanguageProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  delete window.matchMedia;
});

afterEach(() => jest.useRealTimers());

test("starts on the first chapter with one tab per part of the journey", () => {
  renderWalkthrough();

  expect(screen.getAllByRole("tab")).toHaveLength(5);
  expect(screen.getByRole("tab", { name: "Find a school" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("heading", { name: "It starts with where you live." })).toBeInTheDocument();
});

test("plays the next beat on its own, then moves on to the next chapter", () => {
  jest.useFakeTimers();
  renderWalkthrough();

  act(() => jest.advanceTimersByTime(BEAT_MS + 100));
  expect(screen.getByRole("heading", { name: "Every school, side by side." })).toBeInTheDocument();

  act(() => jest.advanceTimersByTime(2 * (BEAT_MS + 100)));
  expect(screen.getByRole("tab", { name: "Book" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("heading", { name: "Picked a school? Now your details." })).toBeInTheDocument();
});

test("pause stops the clock and play resumes it", async () => {
  jest.useFakeTimers();
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  renderWalkthrough();

  await user.click(screen.getByRole("button", { name: "Pause walkthrough" }));
  act(() => jest.advanceTimersByTime(BEAT_MS * 3));
  expect(screen.getByRole("heading", { name: "It starts with where you live." })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Play walkthrough" }));
  act(() => jest.advanceTimersByTime(BEAT_MS + 100));
  expect(screen.getByRole("heading", { name: "Every school, side by side." })).toBeInTheDocument();
});

test("a tab jumps to that chapter and next steps through it", async () => {
  const user = userEvent.setup();
  renderWalkthrough();

  await user.click(screen.getByRole("tab", { name: "Book" }));
  expect(screen.getByRole("heading", { name: "Picked a school? Now your details." })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Next step" }));
  expect(screen.getByRole("heading", { name: "Mark when you're free." })).toBeInTheDocument();
});

test("the speed button cycles 1x, 1.5x and 2x", async () => {
  const user = userEvent.setup();
  renderWalkthrough();
  const speed = screen.getByRole("button", { name: "Change playback speed" });

  expect(speed).toHaveTextContent("1x");
  await user.click(speed);
  expect(speed).toHaveTextContent("1.5x");
  await user.click(speed);
  expect(speed).toHaveTextContent("2x");
  await user.click(speed);
  expect(speed).toHaveTextContent("1x");
});

test("starts paused when the visitor prefers reduced motion", () => {
  window.matchMedia = () => ({ matches: true });
  renderWalkthrough();

  expect(screen.getByRole("button", { name: "Play walkthrough" })).toBeInTheDocument();
});

test("speaks Bahasa Melayu when the site does", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <SelfWalkthrough />
    </LanguageProvider>
  );

  expect(screen.getByRole("tab", { name: "Cari sekolah" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Bermula dari tempat anda tinggal." })).toBeInTheDocument();
});
