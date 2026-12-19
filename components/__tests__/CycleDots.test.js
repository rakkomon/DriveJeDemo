import { render, screen } from "@testing-library/react";
import CycleDots from "../CycleDots";

test("renders one dot per count, using the given test-id prefix", () => {
  render(
    <CycleDots
      count={3}
      activeIndex={0}
      testIdPrefix="thing-dot"
      activeClassName="active"
      inactiveClassName="inactive"
    />
  );

  expect(screen.getAllByTestId(/^thing-dot-/)).toHaveLength(3);
  expect(screen.getByTestId("thing-dot-0")).toBeInTheDocument();
  expect(screen.getByTestId("thing-dot-2")).toBeInTheDocument();
});

test("marks only the active dot with aria-current", () => {
  render(
    <CycleDots
      count={3}
      activeIndex={1}
      testIdPrefix="thing-dot"
      activeClassName="active"
      inactiveClassName="inactive"
    />
  );

  expect(screen.getByTestId("thing-dot-0")).toHaveAttribute("aria-current", "false");
  expect(screen.getByTestId("thing-dot-1")).toHaveAttribute("aria-current", "true");
  expect(screen.getByTestId("thing-dot-2")).toHaveAttribute("aria-current", "false");
});

test("applies activeClassName to the active dot and inactiveClassName to the rest", () => {
  render(
    <CycleDots
      count={2}
      activeIndex={0}
      testIdPrefix="thing-dot"
      activeClassName="active"
      inactiveClassName="inactive"
    />
  );

  expect(screen.getByTestId("thing-dot-0")).toHaveClass("active");
  expect(screen.getByTestId("thing-dot-1")).toHaveClass("inactive");
});
