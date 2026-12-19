import { act, render, renderHook, screen } from "@testing-library/react";
import { useScrollReveal } from "../useScrollReveal";

let observedNodes;
let observerCallback;

class FakeIntersectionObserver {
  constructor(callback) {
    observerCallback = callback;
  }

  observe(node) {
    observedNodes.push(node);
  }

  disconnect() {}
}

beforeEach(() => {
  observedNodes = [];
  observerCallback = null;
  window.IntersectionObserver = FakeIntersectionObserver;
});

afterEach(() => {
  delete window.IntersectionObserver;
});

function Steps({ count }) {
  const { setStepRef } = useScrollReveal(count);
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} ref={setStepRef(index)} data-reveal-index={index} />
      ))}
    </>
  );
}

test("starts with nothing revealed", () => {
  const { result } = renderHook(() => useScrollReveal(4));
  expect(result.current.revealed).toBe(0);
});

test("observes every node assigned via setStepRef", () => {
  render(<Steps count={3} />);
  expect(observedNodes).toHaveLength(3);
});

test("reveals up to the intersecting step's index + 1", () => {
  const { result } = renderHook(() => useScrollReveal(4));

  act(() => {
    observerCallback([
      { isIntersecting: true, target: { dataset: { revealIndex: "1" } } },
    ]);
  });

  expect(result.current.revealed).toBe(2);
});

test("never decreases revealed count when an earlier step re-intersects", () => {
  const { result } = renderHook(() => useScrollReveal(4));

  act(() => {
    observerCallback([
      { isIntersecting: true, target: { dataset: { revealIndex: "2" } } },
    ]);
  });
  expect(result.current.revealed).toBe(3);

  act(() => {
    observerCallback([
      { isIntersecting: true, target: { dataset: { revealIndex: "0" } } },
    ]);
  });
  expect(result.current.revealed).toBe(3);
});

test("ignores entries that are not intersecting", () => {
  const { result } = renderHook(() => useScrollReveal(4));

  act(() => {
    observerCallback([
      { isIntersecting: false, target: { dataset: { revealIndex: "3" } } },
    ]);
  });

  expect(result.current.revealed).toBe(0);
});

test("reveals everything immediately when IntersectionObserver is unavailable", () => {
  delete window.IntersectionObserver;

  const { result } = renderHook(() => useScrollReveal(4));

  expect(result.current.revealed).toBe(4);
});

function StepsWithRevealedCount({ count }) {
  const { revealed, setStepRef } = useScrollReveal(count);
  return (
    <>
      <p data-testid="revealed-count">{revealed}</p>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} ref={setStepRef(index)} data-reveal-index={index} />
      ))}
    </>
  );
}

test("scroll fallback reveals a step whose bounding rect is already above the viewport, even with no intersection event", async () => {
  render(<StepsWithRevealedCount count={3} />);
  const nodes = observedNodes;

  jest.spyOn(nodes[0], "getBoundingClientRect").mockReturnValue({ bottom: -10 });
  jest.spyOn(nodes[1], "getBoundingClientRect").mockReturnValue({ bottom: 400 });
  jest.spyOn(nodes[2], "getBoundingClientRect").mockReturnValue({ bottom: 900 });

  // Only step 0 has scrolled past (bottom <= 0) -> revealed should become 1,
  // even though no IntersectionObserver entry ever fired for it (simulates a
  // jump scroll: End key, scrollbar-track click).
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });

  expect(screen.getByTestId("revealed-count")).toHaveTextContent("1");
});

test("scroll fallback never decreases revealed even if a later scroll event reports fewer steps past", async () => {
  render(<StepsWithRevealedCount count={3} />);
  const nodes = observedNodes;

  jest.spyOn(nodes[0], "getBoundingClientRect").mockReturnValue({ bottom: -10 });
  jest.spyOn(nodes[1], "getBoundingClientRect").mockReturnValue({ bottom: -10 });
  jest.spyOn(nodes[2], "getBoundingClientRect").mockReturnValue({ bottom: 900 });

  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  expect(screen.getByTestId("revealed-count")).toHaveTextContent("2");

  nodes[1].getBoundingClientRect.mockReturnValue({ bottom: 400 });
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  expect(screen.getByTestId("revealed-count")).toHaveTextContent("2");
});
