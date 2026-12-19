import { firebaseTarget } from "./lib/firebase/target.js";

// Fail before Next starts listening, as well as in every portal API's Admin getter.
const config=process.env.APP_MODE === "portal" ? firebaseTarget() : null;
/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.APP_MODE === "portal" && process.env.FIREBASE_TARGET === "emulator" ? { devIndicators: false } : {}),
  distDir: process.env.NEXT_DIST_DIR || ".next",
  env: {
    // The marketing/learner site keeps using its real project unless told otherwise.
    NEXT_PUBLIC_FIREBASE_TARGET: process.env.FIREBASE_TARGET || (process.env.APP_MODE === "portal" ? "emulator" : "production"),
    ...(config ? {
      NEXT_PUBLIC_FIREBASE_PROJECT_ID:config.projectId,
      NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST:config.authHost,
      NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST:config.firestoreHost,
    } : {}),
  },
};

export default nextConfig;
