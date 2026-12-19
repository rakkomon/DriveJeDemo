import { render, screen, act, fireEvent } from "@testing-library/react";
import Reveal from "../Reveal";

const HIDDEN = "motion-safe:opacity-0";

function rectAt(top) {
  return { top, bottom: top + 100, left: 0, right: 100, width: 100, height: 100 };
}

afterEach(() => {
  delete global.IntersectionObserver;
  jest.restoreAllMocks();
});

test("reveals immediately when the browser has no IntersectionObserver", () => {
  render(
    <Reveal>
      <p>Benefit</p>
    </Reveal>
  );

  expect(screen.getByText("Benefit").parentElement).not.toHaveClass(HIDDEN);
});

test("reveals content that is already on screen without waiting for a callback", () => {
  // A document loaded in a background tab is never delivered observer callbacks, so
  // above-the-fold content has to reveal off its own measurement or it stays blank.
  global.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  jest
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue(rectAt(100));

  render(
    <Reveal>
      <p>Above the fold</p>
    </Reveal>
  );

  expect(screen.getByText("Above the fold").parentElement).not.toHaveClass(HIDDEN);
});

test("starts hidden below the fold and reveals when the observer reports it in view", () => {
  let trigger;
  global.IntersectionObserver = class {
    constructor(callback) {
      trigger = callback;
    }
    observe() {}
    disconnect() {}
  };
  jest
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue(rectAt(5000));

  render(
    <Reveal>
      <p>Below the fold</p>
    </Reveal>
  );

  expect(screen.getByText("Below the fold").parentElement).toHaveClass(HIDDEN);

  act(() => trigger([{ isIntersecting: true }]));

  expect(screen.getByText("Below the fold").parentElement).not.toHaveClass(HIDDEN);
});

test("still reveals on scroll when the observer never fires", () => {
  global.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  const rect = jest
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue(rectAt(5000));

  render(
    <Reveal>
      <p>Scrolled to</p>
    </Reveal>
  );
  expect(screen.getByText("Scrolled to").parentElement).toHaveClass(HIDDEN);

  rect.mockReturnValue(rectAt(120));
  act(() => {
    fireEvent.scroll(window);
  });

  expect(screen.getByText("Scrolled to").parentElement).not.toHaveClass(HIDDEN);
});

test("applies the stagger delay it is given", () => {
  render(
    <Reveal delay={140}>
      <p>Third card</p>
    </Reveal>
  );

  expect(screen.getByText("Third card").parentElement).toHaveStyle({
    transitionDelay: "140ms",
  });
});
