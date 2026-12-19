"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore/lite";
import { firebaseApp } from "@/lib/firebase/client";
import { readMatchPrefs, writeMatchPrefs } from "./matching";

// Learner accounts: passwordless email link or Google (Firebase Auth), with a profile at users/{uid} that only its
// owner can read or write (firestore.rules).
export const EMAIL_FOR_SIGN_IN_KEY = "driveje.emailForSignIn";

const AuthContext = createContext(null);
function learnerAuth() {
  const auth = getAuth(firebaseApp);
  if (process.env.NEXT_PUBLIC_FIREBASE_TARGET === "emulator" && !auth.emulatorConfig) {
    if (!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.startsWith("demo-")) throw new Error("Emulator requires a synthetic project");
    connectAuthEmulator(auth, `http://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099"}`, { disableWarnings: true });
  }
  return auth;
}

function rememberEmail(email) {
  try {
    window.localStorage.setItem(EMAIL_FOR_SIGN_IN_KEY, email);
  } catch {
    // The finish page asks for the email again if it was not saved.
  }
}

export function readRememberedEmail() {
  try {
    return window.localStorage.getItem(EMAIL_FOR_SIGN_IN_KEY);
  } catch {
    return null;
  }
}

function forgetEmail() {
  try {
    window.localStorage.removeItem(EMAIL_FOR_SIGN_IN_KEY);
  } catch {
    // Nothing to clean up.
  }
}

// Creates the profile on first sign-in and reconciles match answers: answers given as a guest on this device are
// saved to the account, and an account's saved answers are restored on a new device.
async function syncProfile(db, user) {
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);
  const existing = snapshot.exists() ? snapshot.data() : null;
  const localPrefs = readMatchPrefs();

  const update = { email: user.email, updatedAt: serverTimestamp() };
  if (!existing) {
    update.createdAt = serverTimestamp();
    update.fullName = user.displayName ?? "";
  }
  if (localPrefs?.licenceClass) update.prefs = localPrefs;
  else if (existing?.prefs) writeMatchPrefs(existing.prefs);

  await setDoc(ref, update, { merge: true });
  return { ...existing, ...update, prefs: update.prefs ?? existing?.prefs ?? null };
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null, profile: null });

  useEffect(() => {
    const auth = learnerAuth();
    const db = getFirestore(firebaseApp);
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ status: "signedOut", user: null, profile: null });
        return;
      }
      try {
        const profile = await syncProfile(db, user);
        setState({ status: "signedIn", user, profile });
      } catch {
        // Signed in even if the profile could not be saved this time; it retries on the next sign-in.
        setState({ status: "signedIn", user, profile: null });
      }
    });
  }, []);

  async function saveProfile(fields) {
    if (!state.user) return;
    const db = getFirestore(firebaseApp);
    await setDoc(doc(db, "users", state.user.uid), { ...fields, updatedAt: serverTimestamp() }, { merge: true });
    setState((previous) => ({ ...previous, profile: { ...previous.profile, ...fields } }));
  }

  const value = {
    ...state,
    async signInWithGoogle() {
      await signInWithPopup(learnerAuth(), new GoogleAuthProvider());
    },
    async sendEmailLink(email, next) {
      const query = next ? `?next=${encodeURIComponent(next)}` : "";
      await sendSignInLinkToEmail(learnerAuth(), email, {
        url: `${window.location.origin}/app/sign-in/finish${query}`,
        handleCodeInApp: true,
      });
      rememberEmail(email);
    },
    isEmailLink(url) {
      return isSignInWithEmailLink(learnerAuth(), url);
    },
    async finishEmailLink(email, url) {
      await signInWithEmailLink(learnerAuth(), email, url);
      forgetEmail();
    },
    saveProfile,
    isFavourite(schoolId) {
      return Boolean(state.profile?.favourites?.includes(schoolId));
    },
    async toggleFavourite(schoolId) {
      if (!state.user) return;
      const current = state.profile?.favourites ?? [];
      const favourites = current.includes(schoolId) ? current.filter((id) => id !== schoolId) : [...current, schoolId];
      await saveProfile({ favourites });
    },
    async signOut() {
      await firebaseSignOut(learnerAuth());
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}

// For components that also render outside the booking layout (e.g. in tests) and only use auth when present.
export function useOptionalAuth() {
  return useContext(AuthContext);
}

// Only same-site booking paths are followed after sign-in, so a crafted link can't send people elsewhere.
export function safeNext(value) {
  return typeof value === "string" && value.startsWith("/app") && !value.startsWith("//") ? value : null;
}

export function readNextParam() {
  try {
    return safeNext(new URLSearchParams(window.location.search).get("next"));
  } catch {
    return null;
  }
}

// The booking demo has no accounts: everyone is a guest and Firebase is never contacted, so the demo runs on a
// deployment without Firebase config and no sign-in can create a real account.
const GUEST = { status: "signedOut", user: null, profile: null, isFavourite: () => false };

export function GuestAuthProvider({ children }) {
  return <AuthContext.Provider value={GUEST}>{children}</AuthContext.Provider>;
}

// Lets tests render account screens with a fixed auth state instead of Firebase.
export function AuthTestProvider({ value, children }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
