"use client";

import { useEffect, useRef, useState } from "react";

export function useScrollReveal(count) {
  const nodesRef = useRef([]);
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(count);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = Number(entry.target.dataset.revealIndex);
          setRevealed((prev) => Math.max(prev, index + 1));
        });
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: 0 }
    );

    nodesRef.current.forEach((node) => node && observer.observe(node));

    // Safety net for jump-scrolling (End key, scrollbar-track click, or any other
    // instant scroll): IntersectionObserver only reports intersection at rendered
    // frames, so a step whose trigger band was crossed entirely between frames
    // never fires a callback and would otherwise stay unrevealed forever. A plain
    // scroll check catches this by looking at each node's CURRENT position instead
    // of relying on a threshold having been crossed.
    let frame = null;
    function handleScroll() {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        nodesRef.current.forEach((node, index) => {
          if (!node) return;
          if (node.getBoundingClientRect().bottom <= 0) {
            setRevealed((prev) => Math.max(prev, index + 1));
          }
        });
      });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [count]);

  function setStepRef(index) {
    return (node) => {
      nodesRef.current[index] = node;
    };
  }

  return { revealed, setStepRef };
}
