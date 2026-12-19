const SIZES = {
  default: {
    border: "border-[5px]",
    radius: "rounded-[30px]",
    shadow: "shadow-lift",
    notch: "top-2 h-3 w-16",
    indicator: "bottom-1.5 h-1 w-12",
    padding: "px-3 pb-4 pt-7",
  },
  compact: {
    border: "border-2",
    radius: "rounded-[14px]",
    shadow: "shadow-soft",
    notch: "top-1 h-1.5 w-6",
    indicator: "bottom-1 h-0.5 w-5",
    padding: "px-1.5 pb-2 pt-3.5",
  },
};

export default function PhoneBezel({ children, className = "", size = "default" }) {
  const s = SIZES[size];

  return (
    <div
      className={`relative aspect-[9/19.5] w-full overflow-hidden ${s.radius} border-neutral-900 bg-brand-paper ${s.border} ${s.shadow} ${className}`}
    >
      <div
        data-testid="phone-notch"
        className={`absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-brand-black ${s.notch}`}
      />
      <div className={`h-full w-full overflow-hidden ${s.padding}`}>{children}</div>
      <div
        data-testid="phone-home-indicator"
        className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-brand-black/30 ${s.indicator}`}
      />
    </div>
  );
}
