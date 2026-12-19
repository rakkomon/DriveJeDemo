import { render, screen, fireEvent } from "@testing-library/react";
import { StarIcon } from "../icons";
import { useAutoCycle } from "../../lib/useAutoCycle";
import PillarCard from "../PillarCard";

jest.mock("../../lib/useAutoCycle", () => ({
  useAutoCycle: jest.fn(),
}));

function MockScreen() {
  return <div data-testid="mock-content">Mock</div>;
}

function OtherMockScreen() {
  return <div data-testid="other-mock-content">Other mock</div>;
}

beforeEach(() => {
  useAutoCycle.mockReturnValue({ index: 0 });
});

test("renders icon, title, and detail with no interactive toggle when there are no screens", () => {
  render(<PillarCard Icon={StarIcon} title="Review" detail="Read and write reviews" />);

  expect(screen.getByText("Review")).toBeInTheDocument();
  expect(screen.getByText("Read and write reviews")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("expands on click and stays expanded on a second click", () => {
  render(
    <PillarCard Icon={StarIcon} title="Review" detail="detail" screens={[{ Mock: MockScreen }]} />
  );

  const button = screen.getByRole("button");
  expect(button).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");

  // A mouse click is always preceded by a hover, which already opens the
  // card — click must not toggle it closed again, or hover+click on a real
  // mouse would cancel out and the popup would never stay open.
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
});

test("expands on hover and collapses on mouse leave", () => {
  render(
    <PillarCard Icon={StarIcon} title="Review" detail="detail" screens={[{ Mock: MockScreen }]} />
  );

  const card = screen.getByTestId("pillar-card");
  const button = screen.getByRole("button");

  fireEvent.mouseEnter(card);
  expect(button).toHaveAttribute("aria-expanded", "true");

  fireEvent.mouseLeave(card);
  expect(button).toHaveAttribute("aria-expanded", "false");
});

test("expands on keyboard focus and collapses on blur", () => {
  render(
    <PillarCard Icon={StarIcon} title="Review" detail="detail" screens={[{ Mock: MockScreen }]} />
  );

  const button = screen.getByRole("button");

  fireEvent.focus(button);
  expect(button).toHaveAttribute("aria-expanded", "true");

  fireEvent.blur(button);
  expect(button).toHaveAttribute("aria-expanded", "false");
});

test("renders an explanatory caption under the screen when provided", () => {
  render(
    <PillarCard
      Icon={StarIcon}
      title="Review"
      detail="detail"
      screens={[{ Mock: MockScreen, caption: "See what this screen does" }]}
    />
  );

  expect(screen.getByText("See what this screen does")).toBeInTheDocument();
});

test("does not render screen dots for a single-screen pillar", () => {
  render(
    <PillarCard Icon={StarIcon} title="Review" detail="detail" screens={[{ Mock: MockScreen }]} />
  );

  expect(screen.queryByTestId(/^pillar-screen-dot-/)).not.toBeInTheDocument();
});

test("renders the screen and marks the dot matching useAutoCycle's current index", () => {
  useAutoCycle.mockReturnValue({ index: 1 });

  render(
    <PillarCard
      Icon={StarIcon}
      title="Discover"
      detail="detail"
      screens={[
        { Mock: MockScreen, caption: "First screen" },
        { Mock: OtherMockScreen, caption: "Second screen" },
      ]}
    />
  );

  expect(screen.getByTestId("other-mock-content")).toBeInTheDocument();
  expect(screen.getByText("Second screen")).toBeInTheDocument();
  expect(screen.getByTestId("pillar-screen-dot-1")).toHaveAttribute("aria-current", "true");
  expect(screen.getByTestId("pillar-screen-dot-0")).toHaveAttribute("aria-current", "false");
});

test("passes the screen count and open state to useAutoCycle", () => {
  render(
    <PillarCard
      Icon={StarIcon}
      title="Discover"
      detail="detail"
      screens={[{ Mock: MockScreen }, { Mock: OtherMockScreen }]}
    />
  );

  expect(useAutoCycle).toHaveBeenCalledWith({ length: 2, enabled: false });

  fireEvent.mouseEnter(screen.getByTestId("pillar-card"));

  expect(useAutoCycle).toHaveBeenCalledWith({ length: 2, enabled: true });
});
