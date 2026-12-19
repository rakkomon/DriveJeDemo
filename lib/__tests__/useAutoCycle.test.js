import { act, renderHook } from "@testing-library/react";
import { useAutoCycle, DEFAULT_INTERVAL_MS } from "../useAutoCycle";

afterEach(() => {
  jest.useRealTimers();
  delete window.matchMedia;
});

test("starts at index 0", () => {
  const { result } = renderHook(() => useAutoCycle({ length: 3, enabled: true }));
  expect(result.current.index).toBe(0);
});

test("does not advance while disabled", () => {
  jest.useFakeTimers();
  const { result } = renderHook(() =>
    useAutoCycle({ length: 3, enabled: false, intervalMs: 1000 })
  );

  act(() => {
    jest.advanceTimersByTime(5000);
  });

  expect(result.current.index).toBe(0);
});

test("advances by one, wrapping at length, every intervalMs while enabled", () => {
  jest.useFakeTimers();
  const { result } = renderHook(() =>
    useAutoCycle({ length: 2, enabled: true, intervalMs: 1000 })
  );

  act(() => {
    jest.advanceTimersByTime(1000);
  });
  expect(result.current.index).toBe(1);

  act(() => {
    jest.advanceTimersByTime(1000);
  });
  expect(result.current.index).toBe(0);
});

test("does not advance when there is nothing to cycle through", () => {
  jest.useFakeTimers();
  const { result } = renderHook(() =>
    useAutoCycle({ length: 1, enabled: true, intervalMs: 1000 })
  );

  act(() => {
    jest.advanceTimersByTime(5000);
  });

  expect(result.current.index).toBe(0);
});

test("resets to index 0 when enabled transitions from true to false", () => {
  jest.useFakeTimers();
  const { result, rerender } = renderHook(
    ({ enabled }) => useAutoCycle({ length: 3, enabled, intervalMs: 1000 }),
    { initialProps: { enabled: true } }
  );

  act(() => {
    jest.advanceTimersByTime(1000);
  });
  expect(result.current.index).toBe(1);

  rerender({ enabled: false });
  expect(result.current.index).toBe(0);
});

test("does not advance when prefers-reduced-motion is set", () => {
  jest.useFakeTimers();
  window.matchMedia = () => ({ matches: true });

  const { result } = renderHook(() =>
    useAutoCycle({ length: 3, enabled: true, intervalMs: 1000 })
  );

  act(() => {
    jest.advanceTimersByTime(5000);
  });

  expect(result.current.index).toBe(0);
});

test("uses the default interval when intervalMs is not provided", () => {
  jest.useFakeTimers();
  const { result } = renderHook(() => useAutoCycle({ length: 2, enabled: true }));

  act(() => {
    jest.advanceTimersByTime(DEFAULT_INTERVAL_MS);
  });

  expect(result.current.index).toBe(1);
});
