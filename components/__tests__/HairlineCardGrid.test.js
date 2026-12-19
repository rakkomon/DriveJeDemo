import { render, screen } from "@testing-library/react";
import HairlineCardGrid from "../HairlineCardGrid";

test("renders as the given tag with the given children", () => {
  render(
    <HairlineCardGrid as="dl" tone="soft" gridClassName="md:grid-cols-3">
      <div data-testid="cell-0">A</div>
      <div data-testid="cell-1">B</div>
      <div data-testid="cell-2">C</div>
    </HairlineCardGrid>
  );

  const grid = screen.getByTestId("cell-0").parentElement;
  expect(grid.tagName).toBe("DL");
  expect(grid).toHaveClass("md:grid-cols-3");
  expect(screen.getByTestId("cell-2")).toBeInTheDocument();
});

test("merges an extra className onto the container for caller-specific spacing", () => {
  render(
    <HairlineCardGrid
      as="div"
      tone="soft"
      gridClassName="sm:grid-cols-2"
      className="mt-12"
    >
      <div data-testid="cell-0">A</div>
    </HairlineCardGrid>
  );

  expect(screen.getByTestId("cell-0").parentElement).toHaveClass("mt-12");
});

test("applies the tone's border and background classes to the container", () => {
  render(
    <HairlineCardGrid as="div" tone="yellow" gridClassName="sm:grid-cols-2">
      <div data-testid="cell-0">A</div>
      <div data-testid="cell-1">B</div>
    </HairlineCardGrid>
  );

  const grid = screen.getByTestId("cell-0").parentElement;
  expect(grid).toHaveClass("border-brand-yellow", "bg-brand-yellow");
});

test("does not span the last child when the count is even", () => {
  render(
    <HairlineCardGrid as="div" tone="soft" gridClassName="sm:grid-cols-2" spanLastOnOddAt="sm">
      <div data-testid="cell-0">A</div>
      <div data-testid="cell-1">B</div>
    </HairlineCardGrid>
  );

  expect(screen.getByTestId("cell-1")).not.toHaveClass("sm:col-span-2");
});

test("spans the last child at the given breakpoint when the count is odd", () => {
  render(
    <HairlineCardGrid as="div" tone="soft" gridClassName="sm:grid-cols-2" spanLastOnOddAt="sm">
      <div data-testid="cell-0">A</div>
      <div data-testid="cell-1">B</div>
      <div data-testid="cell-2">C</div>
    </HairlineCardGrid>
  );

  expect(screen.getByTestId("cell-2")).toHaveClass("sm:col-span-2");
  expect(screen.getByTestId("cell-0")).not.toHaveClass("sm:col-span-2");
});

test("does not span the last child when spanLastOnOddAt is omitted, even if count is odd", () => {
  render(
    <HairlineCardGrid as="div" tone="soft" gridClassName="md:grid-cols-3">
      <div data-testid="cell-0">A</div>
      <div data-testid="cell-1">B</div>
      <div data-testid="cell-2">C</div>
    </HairlineCardGrid>
  );

  expect(screen.getByTestId("cell-2")).not.toHaveClass("sm:col-span-2");
});
