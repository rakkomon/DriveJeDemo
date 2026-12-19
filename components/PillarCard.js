"use client";

import { useState } from "react";
import { useAutoCycle } from "@/lib/useAutoCycle";
import PhoneBezel from "./PhoneBezel";
import CycleDots from "./CycleDots";

export default function PillarCard({ Icon, title, detail, screens = [] }) {
  const [open, setOpen] = useState(false);
  const hasMultiple = screens.length > 1;
  const { index } = useAutoCycle({ length: screens.length, enabled: open });

  if (screens.length === 0) {
    return (
      <div className="bg-brand-cream p-8">
        <Icon className="h-7 w-7 text-brand-black" />
        <h3 className="mt-3 font-display text-xl font-bold text-brand-black">{title}</h3>
        <p className="mt-2 text-sm text-neutral-600">{detail}</p>
      </div>
    );
  }

  const { Mock: ActiveMock, caption } = screens[index];

  return (
    <div
      data-testid="pillar-card"
      className="bg-brand-cream p-8"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
      >
        <Icon className="h-7 w-7 text-brand-black" />
        <h3 className="mt-3 font-display text-xl font-bold text-brand-black">{title}</h3>
        <p className="mt-2 text-sm text-neutral-600">{detail}</p>
      </button>

      <div
        className={`grid transition-all duration-300 ease-out ${
          open ? "mt-4 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mx-auto max-w-[200px]">
            <PhoneBezel>
              <div key={index} className="motion-safe:animate-[fade-in_400ms_ease-out]">
                <ActiveMock />
              </div>
            </PhoneBezel>
            {caption && <p className="mt-3 text-center text-xs text-neutral-400">{caption}</p>}
            {hasMultiple && (
              <div className="mt-2">
                <CycleDots
                  count={screens.length}
                  activeIndex={index}
                  testIdPrefix="pillar-screen-dot"
                  activeClassName="bg-brand-black"
                  inactiveClassName="bg-brand-black/20"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
