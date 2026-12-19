export const LAUNCH_DATE = new Date("2027-01-01T00:00:00+08:00");

// Manual launch switch for booking. While off, the landing keeps its countdown and waitlist, the menu has no
// "Book a licence" item and /app shows a holding page. Turned on by setting NEXT_PUBLIC_BOOKING_OPEN=true
// (locally in .env.local; in production only once schools, prices and policies are verified).
//
// Until DriveJe has partner schools, booking runs as a demo on fictional schools (lib/app/demoSchools.js): visitors
// can browse, compare and walk through enrolling, but nobody signs in and nothing is saved, sent or charged. On by
// default; NEXT_PUBLIC_DEMO_SCHOOLS=false returns to the Firestore directory and real enrolments.
export const PILOT_BOOKING = process.env.NEXT_PUBLIC_PILOT_BOOKING === "true";
export const DEMO_SCHOOLS = !PILOT_BOOKING && process.env.NEXT_PUBLIC_DEMO_SCHOOLS !== "false";
// Real booking: accounts, saved enrolments and the enrolment API. Never on while the demo is.
export const BOOKING_OPEN = !DEMO_SCHOOLS && process.env.NEXT_PUBLIC_BOOKING_OPEN === "true";
// Whether the booking tab is shown at all, as the demo or for real.
export const BOOKING_VISIBLE = DEMO_SCHOOLS || BOOKING_OPEN;

// Localhost-only stand-in for the payment gateway: "Pay in full" succeeds immediately so the enrolled journey can be
// tried before the real gateway is connected. Never honoured in a production build, whatever the env says.
export const TEST_PAYMENTS = process.env.NEXT_PUBLIC_TEST_PAYMENTS === "true" && process.env.NODE_ENV !== "production";
