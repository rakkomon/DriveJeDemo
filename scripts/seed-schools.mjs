// Writes the 19 mastersheet schools (lib/app/schools.js) into Firestore `schools/{id}`.
//
//   node --env-file=.env.local scripts/seed-schools.mjs
//
// Needs FIREBASE_SERVICE_ACCOUNT_PATH in .env.local pointing at the Admin key file (kept in .secrets/, never
// committed). Re-running overwrites each school with the seed values, so only run it while the seed file is the
// source of truth: once the team edits schools in /admin, those edits would be lost.
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { SCHOOLS } from "../lib/app/schools.js";

const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
if (!keyPath) {
  console.error("Set FIREBASE_SERVICE_ACCOUNT_PATH in .env.local first.");
  process.exit(1);
}

const db = getFirestore(initializeApp({ credential: cert(keyPath) }));
const batch = db.batch();
for (const { id, ...school } of SCHOOLS) {
  batch.set(db.collection("schools").doc(id), { ...school, updatedAt: FieldValue.serverTimestamp() });
}
await batch.commit();
console.log(`Seeded ${SCHOOLS.length} schools into Firestore.`);
