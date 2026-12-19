import { render, screen } from "@testing-library/react";
import { useScrollReveal } from "../../lib/useScrollReveal";
import VsBadge from "../VsBadge";

jest.mock("../../lib/useScrollReveal", () => ({
  useScrollReveal: jest.fn(),
}));

test("stays hidden until it has scrolled into view", () => {
  useScrollReveal.mockReturnValue({ revealed: 0, setStepRef: () => () => {} });

  render(<VsBadge />);

  expect(screen.getByTestId("vs-badge")).toHaveClass("opacity-0");
});

test("becomes visible and plays its entrance animation once revealed", () => {
  useScrollReveal.mockReturnValue({ revealed: 1, setStepRef: () => () => {} });

  render(<VsBadge />);

  const badge = screen.getByTestId("vs-badge");
  expect(badge).toHaveClass("opacity-100");
  expect(badge).not.toHaveClass("opacity-0");
});

test("renders the VS label", () => {
  useScrollReveal.mockReturnValue({ revealed: 0, setStepRef: () => () => {} });

  render(<VsBadge />);

  expect(screen.getByText("VS")).toBeInTheDocument();
});
