import { render, screen } from "@testing-library/react";
import AppPhoneScreen from "../AppPhoneScreen";

function ScreenA() {
  return <div data-testid="screen-a">A</div>;
}
function ScreenB() {
  return <div data-testid="screen-b">B</div>;
}

const SCREENS = [
  { Mock: ScreenA, caption: "Caption A" },
  { Mock: ScreenB, caption: "Caption B" },
];

test("renders the screen and caption matching the given index", () => {
  render(<AppPhoneScreen screens={SCREENS} index={0} testIdPrefix="dot" />);

  expect(screen.getByTestId("screen-a")).toBeInTheDocument();
  expect(screen.queryByTestId("screen-b")).not.toBeInTheDocument();
  expect(screen.getByText("Caption A")).toBeInTheDocument();
});

test("switches screen and caption when index changes", () => {
  const { rerender } = render(<AppPhoneScreen screens={SCREENS} index={0} testIdPrefix="dot" />);

  rerender(<AppPhoneScreen screens={SCREENS} index={1} testIdPrefix="dot" />);

  expect(screen.getByTestId("screen-b")).toBeInTheDocument();
  expect(screen.getByText("Caption B")).toBeInTheDocument();
});

test("renders one dot per screen using the given testIdPrefix", () => {
  render(<AppPhoneScreen screens={SCREENS} index={1} testIdPrefix="dot" />);

  expect(screen.getByTestId("dot-0")).toHaveAttribute("aria-current", "false");
  expect(screen.getByTestId("dot-1")).toHaveAttribute("aria-current", "true");
});

test("renders no dots for a single screen", () => {
  render(<AppPhoneScreen screens={[SCREENS[0]]} index={0} testIdPrefix="dot" />);

  expect(screen.queryByTestId("dot-0")).not.toBeInTheDocument();
});

test("omits the caption paragraph when the active screen has none", () => {
  const screens = [{ Mock: ScreenA, caption: undefined }];
  render(<AppPhoneScreen screens={screens} index={0} testIdPrefix="dot" />);

  expect(screen.getByTestId("screen-a")).toBeInTheDocument();
  expect(screen.queryByText("Caption A")).not.toBeInTheDocument();
});
