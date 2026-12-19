"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { BOOKING_OPEN, BOOKING_VISIBLE } from "@/lib/launchDate";
import AccountAvatar from "./AccountAvatar";
import LanguageToggle from "./LanguageToggle";
import MenuOverlay from "./MenuOverlay";

// Students is deliberately absent: the logo is that destination now, so listing it
// here as well would mark two separate links as the current page on the home page.
// "Book a licence" only exists once booking is switched on (lib/launchDate.js).
export function siteTabs(bookingOpen) {
  return [
    { key: "how-it-works", labelKey: "nav.howItWorks", href: "/how-it-works" },
    ...(bookingOpen ? [{ key: "book", labelKey: "nav.book", href: "/app" }] : []),
    { key: "learning", labelKey: "nav.learning", href: "/learning" },
    { key: "schools", labelKey: "nav.schools", href: "/schools" },
  ];
}

// Matches the longest .menu-card close transition in globals.css, so the card is
// unmounted only once it has shrunk back into the button.
const MENU_CLOSE_MS = 260;
// Space between the bottom of the header and the top of the menu card.
const MENU_GAP_PX = 8;

export function isTabActive(tab, pathname) {
  if (tab.exact) return pathname === tab.href;
  return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
}

function MenuButton({ ref, open, label, onClick, id, controls }) {
  return (
    <button
      ref={ref}
      type="button"
      id={id}
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-black/15 bg-white/50 px-3 py-2 backdrop-blur transition-colors hover:bg-brand-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue sm:gap-2.5 sm:px-4"
    >
      {/* Three bars that fold into a cross — the state change is the affordance. */}
      <span aria-hidden="true" className="relative block h-3.5 w-5">
        <span
          className={`absolute left-0 block h-0.5 w-5 rounded-full bg-brand-black transition-all duration-300 group-hover:bg-brand-yellow ${
            open ? "top-1.5 rotate-45" : "top-0"
          }`}
        />
        <span
          className={`absolute left-0 top-1.5 block h-0.5 w-5 rounded-full bg-brand-black transition-all duration-300 group-hover:bg-brand-yellow ${
            open ? "opacity-0" : "opacity-100"
          }`}
        />
        <span
          className={`absolute left-0 block h-0.5 w-5 rounded-full bg-brand-black transition-all duration-300 group-hover:bg-brand-yellow ${
            open ? "top-1.5 -rotate-45" : "top-3"
          }`}
        />
      </span>
      <span className="text-[10px] font-bold uppercase tracking-widest transition-colors group-hover:text-brand-yellow sm:text-xs">
        {label}
      </span>
    </button>
  );
}

// The bar takes `t` rather than reading a context, because it is rendered under two
// different providers: the marketing pages supply LanguageContext, the Learning Hub
// supplies LearningLanguageContext. Same split as LanguageToggle/LanguageButton.
export function AudienceTabsBar({ t, languageControl, accountControl, learning = false, bookingOpen = BOOKING_VISIBLE, subItems }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The menu is closed the moment `open` flips; `leaving` only keeps the panel painted
  // while it folds away, inert and hidden from assistive tech.
  const [leaving, setLeaving] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const [anchor, setAnchor] = useState(null);
  const buttonRef = useRef(null);

  // Set during render, not in an effect: an effect would let the panel unmount for one
  // frame and come back already folded, skipping the close it is there to show.
  if (open !== prevOpen) {
    setPrevOpen(open);
    setLeaving(!open);
  }

  // Any navigation closes the panel, including a back/forward that changes route
  // without the link's own onClick running.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => setLeaving(false), MENU_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  function toggleMenu() {
    // The card hangs just below the header, lined up with the button, and grows from the
    // button's centre so it visibly comes from the control. Measured only on opening: the
    // label widens to "Close", and a moving centre would send the card back somewhere
    // other than where it came from.
    const button = buttonRef.current;
    if (!open && button) {
      const rect = button.getBoundingClientRect();
      const headerBottom = button.closest("header")?.getBoundingClientRect().bottom ?? rect.bottom;
      const top = headerBottom + MENU_GAP_PX;
      setAnchor({
        top,
        left: rect.left,
        origin: `${rect.width / 2}px ${rect.top + rect.height / 2 - top}px`,
      });
    }
    setOpen((wasOpenNow) => !wasOpenNow);
  }

  function closeMenu() {
    setOpen(false);
    // Send focus back to the control that opened the panel, not to the top of the page.
    buttonRef.current?.focus();
  }

  return (
    <>
      <header
        // The bar keeps its own pale background even with the panel open: the logo's
        // steering wheel is brand yellow, so on the yellow panel it disappears and the
        // mark reads as broken.
        className={`sticky top-0 z-50 border-b border-black/10 px-4 py-3 backdrop-blur-md solid:backdrop-blur-none md:px-12 ${
          learning ? "bg-[#FAF8F2]/85 solid:bg-[#FAF8F2]" : "bg-brand-paper/85 solid:bg-brand-paper"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3">
          <MenuButton
            ref={buttonRef}
            id="site-menu-button"
            controls="site-menu"
            open={open}
            label={t(open ? "nav.close" : "nav.menu")}
            onClick={toggleMenu}
          />

          {/* The logo is the students tab now: it is the way home, and on the home
              page it is the thing that is current. */}
          <Link
            href="/"
            aria-label={t("brand.name")}
            aria-current={pathname === "/" ? "page" : undefined}
            className="block shrink-0 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
          >
            <Image
              src="/logo-horizontal.png"
              alt=""
              width={160}
              height={48}
              priority
              className="h-6 w-auto sm:h-8"
            />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            {accountControl}
            {languageControl}
          </div>
        </div>
      </header>

      {(open || leaving) && (
        <MenuOverlay
          id="site-menu"
          closing={!open}
          anchor={anchor}
          t={t}
          items={siteTabs(bookingOpen)}
          subItems={subItems}
          pathname={pathname}
          isActive={isTabActive}
          onClose={closeMenu}
          labelledBy="site-menu-button"
        />
      )}
    </>
  );
}

export default function AudienceTabs() {
  const { t } = useLanguage();

  // Marketing pages don't load the learner account, so the avatar goes to sign-in, which sends anyone already
  // signed in straight on to their account. The booking demo has no accounts, so no avatar.
  const account = BOOKING_OPEN ? <AccountAvatar href="/app/sign-in?next=/app/profile" label={t("nav.account")} /> : null;

  return <AudienceTabsBar t={t} languageControl={<LanguageToggle />} accountControl={account} />;
}
