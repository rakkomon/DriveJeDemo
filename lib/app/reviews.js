"use client";

import { collection, doc, getDocs, getFirestore, query, serverTimestamp, setDoc, where } from "firebase/firestore/lite";
import { firebaseApp } from "@/lib/firebase/client";

// DriveJe reviews. Only a learner with an active or completed enrolment at the school can write one, once per
// enrolment (the review's id is the enrolment id); firestore.rules enforces both. Reviews are public to read.
export async function fetchReviews(schoolId) {
  const snapshot = await getDocs(query(collection(getFirestore(firebaseApp), "reviews"), where("schoolId", "==", schoolId)));
  return snapshot.docs
    .map((review) => ({ id: review.id, ...review.data() }))
    .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
}

export async function submitReview({ enrolment, uid, rating, text, authorName }) {
  const review = {
    schoolId: enrolment.schoolId,
    enrolmentId: enrolment.id,
    uid,
    rating,
    text,
    authorName,
    packageName: enrolment.packageName,
    licenceClass: enrolment.licenceClass,
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(getFirestore(firebaseApp), "reviews", enrolment.id), review);
  return { id: enrolment.id, ...review, createdAt: { seconds: Math.floor(Date.now() / 1000) } };
}

// "Aiman Hakim" -> "Aiman H.", so reviews read as real people without publishing full names.
export function reviewerName(fullName) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DriveJe learner";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0]}.`;
}
