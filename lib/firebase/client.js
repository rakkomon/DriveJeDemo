import { getApp, getApps, initializeApp } from "firebase/app";
import {connectFirestoreEmulator,getFirestore} from "firebase/firestore/lite";

// Public web-app config: safe to ship to the browser, access is controlled by firestore.rules.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(config);
// Connect the existing public-directory/learner Firestore client locally too.
// Portal Auth and full Firestore are connected in StaffContext on the browser.
if((process.env.NEXT_PUBLIC_FIREBASE_TARGET || "emulator") === "emulator" && config.projectId) {
  if(!config.projectId.startsWith("demo-"))throw new Error("Emulator mode requires a synthetic Firebase project ID");
  const [host,port]=(process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST||"127.0.0.1:8080").split(":");
  connectFirestoreEmulator(getFirestore(firebaseApp),host,Number(port));
}
