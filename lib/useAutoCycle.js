"use client";

import { useEffect, useState } from "react";

export const DEFAULT_INTERVAL_MS = 4000;

export function useAutoCycle({ length, enabled, intervalMs = DEFAULT_INTERVAL_MS }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setIndex(0);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || length <= 1) {
      return undefined;
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [enabled, length, intervalMs]);

  return { index };
}
