import { render, screen } from "@testing-library/react";
import PhoneBezel from "../PhoneBezel";

test("renders children inside the phone screen area", () => {
  render(
    <PhoneBezel>
      <div data-testid="screen-content">Screen content</div>
    </PhoneBezel>
  );

  expect(screen.getByTestId("screen-content")).toBeInTheDocument();
});

test("renders both a top notch and a bottom home indicator", () => {
  render(
    <PhoneBezel>
      <div>Content</div>
    </PhoneBezel>
  );

  expect(screen.getByTestId("phone-notch")).toBeInTheDocument();
  expect(screen.getByTestId("phone-home-indicator")).toBeInTheDocument();
});

test("defaults to the default size's thicker border", () => {
  render(
    <PhoneBezel>
      <div>Content</div>
    </PhoneBezel>
  );

  expect(screen.getByTestId("phone-notch").parentElement).toHaveClass("border-[5px]");
});

test("renders a thinner border and smaller notch/indicator at compact size", () => {
  render(
    <PhoneBezel size="compact">
      <div>Content</div>
    </PhoneBezel>
  );

  const bezel = screen.getByTestId("phone-notch").parentElement;
  expect(bezel).toHaveClass("border-2");
  expect(screen.getByTestId("phone-notch")).toHaveClass("h-1.5", "w-6");
  expect(screen.getByTestId("phone-home-indicator")).toHaveClass("h-0.5", "w-5");
});
