"use client";

import BookingPage from "./BookingPage";

export default function BookingClosed() {
  return <BookingPage titleKey="closed.title" bodyKey="closed.body" cta={{ href: "/", labelKey: "closed.cta" }} showNote={false} />;
}
