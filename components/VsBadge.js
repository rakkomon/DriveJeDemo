"use client";

import { useScrollReveal } from "@/lib/useScrollReveal";

export default function VsBadge() {
  const { revealed, setStepRef } = useScrollReveal(1);
  const hasEntered = revealed > 0;

  return (
    <div
      ref={setStepRef(0)}
      data-reveal-index={0}
      data-testid="vs-badge"
      aria-hidden="true"
      className={
        "z-10 mx-auto flex h-16 w-16 flex-shrink-0 -rotate-[8deg] items-center justify-center rounded-full bg-brand-black shadow-lift md:sticky md:top-36 md:h-20 md:w-20 " +
        (hasEntered
          ? "opacity-100 motion-safe:animate-[vs-pop_500ms_ease-out]"
          : "opacity-0")
      }
    >
      <span className="font-display text-2xl font-extrabold italic tracking-tight text-brand-yellow md:text-3xl">
        VS
      </span>
    </div>
  );
}
