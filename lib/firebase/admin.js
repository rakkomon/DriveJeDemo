import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { firebaseTarget } from "./target.js";

// Server-only Firebase Admin. Credentials come from FIREBASE_SERVICE_ACCOUNT_PATH (a key file outside git, used
// locally) or FIREBASE_SERVICE_ACCOUNT (the same JSON as one env var, for Vercel). Never import this from a client
// component: the "server-only" import makes that a build error.
function credential() {
  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return cert({ projectId: process.env.FIREBASE_PROJECT_ID, clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,"\n") });
  }
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (inline) return cert(JSON.parse(inline));
  const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (path) return cert(path);
  throw new Error("Firebase Admin needs FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_PATH");
}

// Lazy initialization keeps build-time route discovery from requiring a private key.
// Portal runtime additionally fails closed unless public/server project IDs agree.
export function getAdminServices() {
  const config=firebaseTarget();
  if(config.target === "emulator") {
    process.env.FIREBASE_AUTH_EMULATOR_HOST=config.authHost;
    process.env.FIRESTORE_EMULATOR_HOST=config.firestoreHost;
  } else {delete process.env.FIREBASE_AUTH_EMULATOR_HOST;delete process.env.FIRESTORE_EMULATOR_HOST;}
  let app = getApps()[0];
  if (!app) {
    app = initializeApp(config.target === "emulator" ? { projectId:config.projectId } : { credential:credential(), projectId:config.projectId });
  }
  if(app.options.projectId && app.options.projectId!==config.projectId)throw new Error("Firebase app project does not match the requested target");
  return { db: getFirestore(app), auth: getAuth(app) };
}
function lazyService(key) {
  return new Proxy({}, { get(_target, name) {
    const service = getAdminServices()[key];
    const value = service[name];
    return typeof value === "function" ? value.bind(service) : value;
  } });
}
export const adminDb = lazyService("db");
export const adminAuth = lazyService("auth");
