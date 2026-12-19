"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import RoadTraffic from "./RoadTraffic";

const FOCUSABLE = 'a[href], button:not([disabled])';

/**
 * The navigation card that drops from the header's menu button, over a light dim of the
 * page. Tapping the dimmed page closes it, as does Escape or choosing a destination.
 *
 * Rendered only while open, so the links genuinely are not reachable when the menu
 * is closed — no hidden tab stops, and nothing for a screen reader to wander into.
 * While `closing` it stays painted only to fold back into the button: inert, hidden
 * from assistive tech, and no longer trapping focus or locking the page.
 */
export default function MenuOverlay({ id, t, items, subItems, pathname, isActive, onClose, labelledBy, closing = false, anchor }) {
  const panelRef = useRef(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || closing) return;

    // The panel covers the page, so focus has to be kept inside it while it is up.
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(panel.querySelectorAll(FOCUSABLE));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    // Stop the page behind scrolling under the panel. This goes on <html>, not <body>: with body's
    // overflow-x: clip (globals.css), overflow on body turns it into its own scroll container, which strands
    // the sticky header at the top of the document whenever the menu is opened mid-page.
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      root.style.overflow = previousOverflow;
    };
  }, [onClose, closing]);

  return (
    <div
      aria-hidden={closing || undefined}
      inert={closing}
      data-closing={closing || undefined}
      // The header stays above this layer (z-50), so the button that opened the menu is
      // never dimmed and is always there to close it again.
      className="fixed inset-0 z-40"
      style={
        anchor && {
          "--menu-top": `${anchor.top}px`,
          "--menu-left": `${anchor.left}px`,
          "--menu-origin": anchor.origin,
        }
      }
    >
      <div aria-hidden="true" onClick={onClose} className="menu-scrim absolute inset-0 bg-black/25" />

      {/* Lined up with the menu button's left edge, and mirrored on the right on phones so
          the card sits centred with the page showing round it. */}
      <div
        ref={panelRef}
        id={id}
        role={closing ? undefined : "dialog"}
        aria-modal={closing ? undefined : "true"}
        aria-labelledby={closing ? undefined : labelledBy}
        className="menu-card absolute left-(--menu-left,1rem) right-(--menu-left,1rem) top-(--menu-top,4.5rem) overflow-hidden rounded-3xl border border-black/15 bg-brand-yellow shadow-lift md:right-auto md:w-[26rem]"
      >
        <div className="max-h-[calc(100dvh-var(--menu-top,4.5rem)-1rem)] overflow-y-auto px-5 pb-20 pt-2 md:px-6">
          <nav>
            <ul>
              {items.map((item, index) => {
                const active = isActive(item, pathname);

                return (
                  <li key={item.key} className="border-b border-black/15 last:border-b-0">
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      style={{ animationDelay: `${index * 70}ms` }}
                      // Full-width rows nudge on press like they do on hover, rather than shrinking.
                      className="motion-safe:animate-[menu-item-in_500ms_cubic-bezier(0.16,1,0.3,1)_both] group flex items-center justify-between gap-6 py-4 active:scale-100"
                    >
                      <span className="flex min-w-0 items-center gap-4">
                        {/* The dot is the only marker of the current section — a filled
                            pill would fight the oversized type. */}
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-brand-black transition-colors ${
                            active ? "bg-brand-black" : "bg-transparent"
                          }`}
                        />
                        <span className="font-display text-2xl font-extrabold leading-none tracking-tight transition-transform duration-300 group-hover:translate-x-1 group-active:translate-x-1 md:text-3xl">
                          {t(item.labelKey)}
                        </span>
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 md:h-6 md:w-6"
                      >
                        <path
                          d="M4 12h15M13 6l6 6-6 6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>

                    {/* Inside the booking tab its own pages sit under its row, so the one menu
                        also navigates the section the visitor is in. */}
                    {item.key === "book" && subItems?.length > 0 && (
                      <ul className="mb-4 ml-1 border-l border-black/20 pl-5">
                        {subItems.map((subItem, subIndex) => {
                          const subActive = isActive(subItem, pathname);
                          return (
                            <li key={subItem.href}>
                              <Link
                                href={subItem.href}
                                onClick={onClose}
                                aria-current={subActive ? "page" : undefined}
                                style={{ animationDelay: `${(index + subIndex + 1) * 70}ms` }}
                                className="motion-safe:animate-[menu-item-in_500ms_cubic-bezier(0.16,1,0.3,1)_both] group flex items-center gap-3 py-2"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-2 w-2 shrink-0 rounded-full border-[1.5px] border-brand-black ${
                                    subActive ? "bg-brand-black" : "bg-transparent"
                                  }`}
                                />
                                <span className="font-display text-lg font-extrabold tracking-tight transition-transform duration-300 group-hover:translate-x-1 md:text-xl">
                                  {t(subItem.labelKey)}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <RoadTraffic compact />
      </div>
    </div>
  );
}
