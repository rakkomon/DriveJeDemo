import Image from "next/image";
import { initials } from "@/lib/app/schoolInfo";

// A school's photo, or branded placeholder art (brand yellow, the school's initials, the steering-wheel mark) when the
// school has no usable photo. Fills its parent, which sets the size and shape.
export default function SchoolPhoto({ school, photo = school.photos?.[0], sizes = "(min-width: 1024px) 25vw, 90vw", priority = false }) {
  if (photo) {
    return (
      <Image
        src={photo.src}
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
    );
  }
  return (
    <div aria-hidden="true" className="relative flex h-full w-full items-center justify-center overflow-hidden bg-brand-yellow">
      <Image src="/logo-icon.png" alt="" width={160} height={160} className="absolute -bottom-6 -right-6 h-32 w-32 opacity-25" />
      <span className="font-display text-5xl font-extrabold tracking-tight">{initials(school.name)}</span>
    </div>
  );
}
