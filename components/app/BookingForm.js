import PhotoBackdrop, { PHOTOS } from "../PhotoBackdrop";

// Form pieces shared by the account screens, matching the landing page's waitlist form.
export const labelClassName = "text-xs font-bold uppercase tracking-wide text-neutral-500";
export const inputClassName =
  "mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-brand-black placeholder:text-neutral-400 focus:border-brand-blue focus:outline-none";
export const primaryButtonClassName =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-black px-6 font-display font-bold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-60";
export const secondaryButtonClassName =
  "inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-black/10 bg-white px-6 font-bold transition-colors hover:bg-brand-yellow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-60";

export function TitleBand({ children, photo = PHOTOS.learner, position = "center 68%" }) {
  return (
    <section className="relative overflow-hidden border-b border-black/10 bg-brand-yellow px-6 py-14 md:px-12 md:py-20">
      <PhotoBackdrop src={photo} priority position={position} />
      <div className="relative mx-auto max-w-6xl">
        <h1 className="font-display text-[2.5rem] font-extrabold leading-[0.95] tracking-tight md:text-6xl">{children}</h1>
      </div>
    </section>
  );
}

export function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-3xl border border-black/10 bg-white p-6 shadow-soft md:p-8 ${className}`}>
      {children}
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  );
}
