"use client";

import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useAuth } from "@/lib/app/AuthContext";
import AccountAvatar, { accountInitial } from "../AccountAvatar";
import { AudienceTabsBar } from "../AudienceTabs";
import { LanguageButton } from "../LanguageToggle";

// The booking tab's own pages, nested under "Book a licence" in the site menu while the visitor is in this tab.
// Personal pages appear once signed in; before that the last item is the way to sign in. Compare is reached from
// the school cards and the compare bar, so it is not listed here.
const BROWSE_ITEMS = [
  { href: "/app", labelKey: "sub.find", exact: true },
  { href: "/app/onboarding", labelKey: "sub.match" },
];

export function bookingSubItems(signedIn, demo = false) {
  if (demo) return BROWSE_ITEMS;
  return signedIn
    ? [
        ...BROWSE_ITEMS,
        { href: "/app/enrolment", labelKey: "sub.enrolment" },
        { href: "/app/schedule", labelKey: "sub.schedule" },
        { href: "/app/profile", labelKey: "sub.account" },
      ]
    : [...BROWSE_ITEMS, { href: "/app/sign-in", labelKey: "sub.signIn" }];
}

// The demo has no accounts, so it shows neither the account pages nor the way to sign in.
export default function BookingHeader({ bookingOpen, demo = false }) {
  const { language, toggleLanguage, t } = useAppLanguage();
  const { status, user, profile } = useAuth();
  const signedIn = status === "signedIn";

  return (
    <AudienceTabsBar
      t={t}
      bookingOpen={bookingOpen}
      subItems={bookingOpen ? bookingSubItems(signedIn, demo) : undefined}
      accountControl={
        bookingOpen && !demo ? (
          signedIn ? (
            <AccountAvatar href="/app/profile" label={t("sub.account")} initial={accountInitial(user, profile)} />
          ) : (
            <AccountAvatar href="/app/sign-in" label={t("sub.signIn")} />
          )
        ) : null
      }
      languageControl={<LanguageButton language={language} onClick={toggleLanguage} ariaLabel={t("language.toggle")} />}
    />
  );
}
