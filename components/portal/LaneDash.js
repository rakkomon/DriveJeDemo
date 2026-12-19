// The site's one recurring mark: a short stretch of asphalt with the yellow centre line, the same road the
// hero's traffic drives on. It sits before a section label in place of a pill badge.
export default function LaneDash({ className = "" }) {
  return (
    <span aria-hidden="true" className={`inline-flex h-2 w-8 shrink-0 items-center gap-1 rounded-[2px] bg-brand-black px-1 ${className}`}>
      <span className="h-0.5 flex-1 rounded-full bg-brand-yellow" />
      <span className="h-0.5 flex-1 rounded-full bg-brand-yellow" />
    </span>
  );
}
