import { render, screen } from "@testing-library/react";
import { content } from "@/lib/content";
import { buildJourneyScreens, buildMockCopy } from "../screenMocks";

const t = (key) => content.en[key] ?? key;
const tBm = (key) => content.bm[key] ?? key;

describe("buildJourneyScreens", () => {
  test("returns the canonical 4-screen journey with the right caption keys, in order", () => {
    const screens = buildJourneyScreens(t);

    expect(screens.map((screen) => screen.captionKey)).toEqual([
      "solution.discoverCaption",
      "solution.compareCaption",
      "solution.bookCaption",
      "solution.learnCaption",
    ]);
  });

  test("each screen's Mock renders real, already-translated content", () => {
    const screens = buildJourneyScreens(t);
    const ActiveScreen = screens[0].Mock;

    render(<ActiveScreen />);

    expect(screen.getByText("Good morning")).toBeInTheDocument();
    expect(screen.getByText("Find Schools")).toBeInTheDocument();
  });

  test("renders in bm when built with the bm t()", () => {
    const screens = buildJourneyScreens(tBm);
    const ActiveScreen = screens[0].Mock;

    render(<ActiveScreen />);

    expect(screen.getByText("Selamat pagi")).toBeInTheDocument();
    expect(screen.getByText("Cari Sekolah")).toBeInTheDocument();
  });
});

describe("buildMockCopy", () => {
  test("resolves every mock's copy bundle from a single t()", () => {
    const copy = buildMockCopy(t);

    expect(copy.home.greeting).toBe("Good morning");
    expect(copy.waiting.pending).toBe("Pending...");
    expect(copy.schedule.days).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
    expect(copy.schedule.lessons).toHaveLength(3);
    expect(copy.feeBreakdown.included).toHaveLength(5);
  });

  test("shares one shared string across the mocks that reuse it", () => {
    const copy = buildMockCopy(t);

    expect(copy.pay.popular).toBe(copy.schoolsList.popular);
    expect(copy.pay.paymentMethod).toBe(copy.feeBreakdown.paymentMethod);
  });
});
