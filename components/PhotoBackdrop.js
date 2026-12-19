import Image from "next/image";

// Full-bleed photo behind a section's content. Place inside a `relative overflow-hidden` section.
//
// tone="duotone" shows the brand black-and-yellow version of the photo, pre-rendered into public/photos/duotone by
// scripts/make-duotone.mjs (CSS blend modes were unreliable next to animated layers). The wash keeps text readable:
//   "side"   - solid yellow behind the text column on wide screens, fading out to reveal the photo on the right
//              (top-to-bottom on phones, where the text spans the width);
//   "full"   - an even yellow veil over the whole photo, for sections with centred text;
//   "dark"   - a black veil for white text (used with tone="natural").
export const PHOTOS = {
  interchange: "/photos/kl-highway-interchange-aerial.jpg",
  crossroad: "/photos/shah-alam-crossroad-aerial.jpg",
  bridge: "/photos/penang-second-bridge-highway.jpg",
  driverSeat: "/photos/penang-highway-daytime.jpg",
  nightHighway: "/photos/kl-cars-night-highway.jpg",
  cityNight: "/photos/kl-bukit-bintang-street-night.jpg",
  coastHighway: "/photos/johor-permas-jaya-highway-aerial.jpg",
  instructor: "/photos/driving-instructor-lesson.jpg",
  learner: "/photos/learner-at-the-wheel.jpg",
  phoneNav: "/photos/driver-phone-navigation.jpg",
};

const WASHES = {
  side: "bg-gradient-to-b from-brand-yellow via-brand-yellow/85 to-brand-yellow/40 md:bg-gradient-to-r md:from-brand-yellow md:via-brand-yellow/80 md:to-brand-yellow/0",
  full: "bg-brand-yellow/70",
  dark: "bg-gradient-to-t from-black/80 via-black/45 to-black/25",
  none: "",
};

export default function PhotoBackdrop({ src, tone = "duotone", wash = "side", priority = false, position = "center" }) {
  return (
    <div aria-hidden="true" className={`absolute inset-0 -z-0 ${tone === "duotone" ? "bg-brand-yellow" : "bg-brand-black"}`}>
      <Image
        src={tone === "duotone" ? src.replace("/photos/", "/photos/duotone/") : src}
        alt=""
        fill
        priority={priority}
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: position }}
      />
      {wash !== "none" && <div className={`absolute inset-0 ${WASHES[wash]}`} />}
    </div>
  );
}

// A natural-colour photo in a rounded frame, for photos placed within content rather than behind it.
export function FramedPhoto({ src, className = "", sizes = "(min-width: 768px) 40vw, 90vw", position = "center" }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl shadow-lift ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} className="object-cover" style={{ objectPosition: position }} />
    </div>
  );
}
