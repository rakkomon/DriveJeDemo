"use client";

/**
 * The ambient traffic band that anchors the yellow hero.
 *
 * The subject of this whole site is one thing — learning to drive in Malaysian
 * traffic — so the band is not decoration: a slow learner car carrying an L plate
 * keeps getting overtaken by faster traffic, which is the product's premise in one
 * image. Black asphalt and yellow lane dashes come straight from the brand palette,
 * so nothing new is introduced to carry it.
 *
 * Non-interactive and hidden from assistive tech. Every car is positioned as a
 * percentage of the band, so under `prefers-reduced-motion` the animations simply
 * stop and what remains is a still, legible traffic scene rather than an empty road.
 */

// Positions are in `cqw` — a percentage of the band itself, not the window — so the same
// road works full-bleed under a section and inside the small menu card.
const TRAFFIC = [
  { seconds: 13, delay: -2, start: "4cqw", scale: 0.78, body: "fill-brand-paper" },
  { seconds: 9, delay: -6, start: "48cqw", scale: 0.92, body: "fill-white" },
  { seconds: 16, delay: -11, start: "70cqw", scale: 0.7, body: "fill-brand-paper", wideOnly: true },
  { seconds: 11, delay: -14, start: "90cqw", scale: 0.85, body: "fill-white", wideOnly: true },
];

// Deliberately the slowest thing on the road, and the only one that is labelled.
const LEARNER = { seconds: 24, delay: -4, start: "26cqw", scale: 1 };

function Car({ bodyClassName = "fill-brand-paper", learner = false }) {
  return (
    <svg
      viewBox="0 0 120 48"
      className="h-full w-auto"
      role="presentation"
      focusable="false"
    >
      {/* A compact three-box saloon — the ordinary car a Malaysian learner actually
          sits in — drawn in the same 2px-black outline language as the site's cards. */}
      <path
        d="M4 38V31q0-3 4-3.5L30 25l10-12q3-3 8-3h24q5 0 8 3l10 12 22 3q4 1 4 5v5Z"
        className={bodyClassName}
        stroke="#000"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Windows carry the brand yellow, so the traffic reads as DriveJe's own. */}
      <path d="M34 24l8-9.5h15V24Z" fill="#ffde59" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M61 14.5h12l11 9.5H61Z" fill="#ffde59" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="34" cy="40" r="7.5" fill="#000" />
      <circle cx="34" cy="40" r="2.5" className="fill-brand-paper" />
      <circle cx="86" cy="40" r="7.5" fill="#000" />
      <circle cx="86" cy="40" r="2.5" className="fill-brand-paper" />
      {learner && (
        <>
          {/* The L plate rides on the back, where a real one does. */}
          <rect x="9" y="28" width="13" height="11" rx="2" fill="#000" />
          <path d="M13 30.5v6h5" stroke="#ffde59" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

// `compact` is the slim road along the bottom of the menu card: shorter, and without the
// two extra cars that only fit on a full-width band.
export default function RoadTraffic({ compact = false }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 select-none overflow-hidden [container-type:inline-size]"
    >
      {/* Traffic sits on the asphalt, so it is laid out above the road strip. */}
      <div className={`relative ${compact ? "h-9" : "h-12 md:h-20"}`}>
        {[...TRAFFIC, { ...LEARNER, learner: true }].map((car, index) => (
          <div
            key={index}
            className={`motion-safe:animate-[drive-across_linear_infinite] absolute bottom-0 left-0 ${
              compact ? "h-8" : "h-10 md:h-16"
            } ${car.wideOnly ? (compact ? "hidden" : "hidden md:block") : ""}`}
            style={{
              // `translate` doubles as the resting position and as the property the
              // keyframes drive, so a running animation overrides it and a stopped one
              // (prefers-reduced-motion) leaves the car parked here instead of off-screen.
              translate: `${car.start} 0`,
              animationDuration: `${car.seconds}s`,
              animationDelay: `${car.delay}s`,
              scale: `${car.scale ?? 1}`,
              transformOrigin: "bottom left",
            }}
          >
            <Car bodyClassName={car.body} learner={car.learner} />
          </div>
        ))}
      </div>

      {/* The road itself: black asphalt with a single brand-yellow centre line. The
          gradient is set inline rather than through arbitrary Tailwind utilities,
          which fight each other over background-size and paint full-height bars. */}
      <div className={`relative bg-brand-black ${compact ? "h-7" : "h-10 md:h-14"}`}>
        <div
          className="motion-safe:animate-[road-dashes_linear_infinite] absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to right, #ffde59 0 44px, transparent 44px 96px)",
            backgroundSize: "96px 100%",
            backgroundRepeat: "repeat-x",
          }}
        />
      </div>
    </div>
  );
}
