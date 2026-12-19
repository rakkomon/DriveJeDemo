"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reveals its children on scroll — a rise and fade, staggered by `delay`.
 *
 * Reveals once and stays revealed, so scrolling back up never un-reveals something
 * already seen. The hidden state is applied only under `motion-safe`, so a visitor
 * who asks for reduced motion gets the finished layout with no transition at all.
 *
 * Because the hidden state is `opacity: 0`, anything that stops this component from
 * reaching its revealed state hides real page content, so it reveals through three
 * independent routes — the same belt-and-braces `useScrollReveal` already uses:
 *
 *   1. No `IntersectionObserver` at all (old browsers, jsdom) — reveal immediately.
 *   2. Already on screen when it mounts — reveal immediately, without waiting for a
 *      callback. A document that is hidden at load (opened in a background tab) is
 *      never delivered observer callbacks by Chrome, which would otherwise leave
 *      above-the-fold content blank.
 *   3. Otherwise, whichever of the observer or a plain scroll listener fires first.
 */
export default function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    let observer = null;

    function isOnScreen() {
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.88 && rect.bottom > 0;
    }

    function handleScroll() {
      if (isOnScreen()) reveal();
    }

    function reveal() {
      setRevealed(true);
      window.removeEventListener("scroll", handleScroll);
      if (observer) observer.disconnect();
    }

    if (isOnScreen()) {
      setRevealed(true);
      return;
    }

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) reveal();
      },
      // Fire a little before the element reaches the bottom edge, so the motion reads
      // as the page arriving rather than as content popping in late.
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(element);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out ${
        revealed ? "" : "motion-safe:translate-y-6 motion-safe:opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}
