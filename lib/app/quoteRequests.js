"use client";

import { addDoc, collection, getFirestore, serverTimestamp } from "firebase/firestore/lite";
import { firebaseApp } from "@/lib/firebase/client";

// A quote request for a school that hasn't published its packages. Anyone may send one; only the DriveJe team can
// read them (firestore.rules), and they become the leads taken to the school when pitching.
export async function sendQuoteRequest({ schoolId, name, contact, licenceClass, message, uid }) {
  await addDoc(collection(getFirestore(firebaseApp), "quoteRequests"), {
    schoolId,
    name,
    contact,
    licenceClass,
    message,
    uid: uid ?? null,
    createdAt: serverTimestamp(),
  });
}
