import Link from "next/link";

// The student's way into their account from any page: a person icon while signed out, their initial once signed in.
export default function AccountAvatar({ href, label, initial }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      data-testid="account-avatar"
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border font-display text-sm font-extrabold uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue ${
        initial
          ? "border-brand-black bg-brand-black text-brand-yellow hover:bg-neutral-800"
          : "border-black/15 bg-white/50 backdrop-blur hover:bg-brand-yellow"
      }`}
    >
      {initial || (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      )}
    </Link>
  );
}

// Signed-in initial: the name they gave, else their Google name, else their email.
export function accountInitial(user, profile) {
  const source = profile?.fullName || user?.displayName || user?.email || "";
  return source.trim().charAt(0).toUpperCase();
}
