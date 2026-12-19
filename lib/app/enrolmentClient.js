"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, getFirestore, limit, query, where } from "firebase/firestore/lite";
import { firebaseApp } from "@/lib/firebase/client";
import { PILOT_BOOKING } from "@/lib/launchDate";
import { OPEN_STATUSES, paymentId } from "./enrolment";
import { useOptionalAuth } from "./AuthContext";

export class ReserveError extends Error {
  constructor(code, fields) {
    super(code);
    this.code = code;
    this.fields = fields;
  }
}

// Asks the server to enrol the learner: it reserves the full payment, or pays it in test mode. Only the choice and the
// learner's details are sent; the server prices it.
export async function reserveEnrolment(user, input) {
  const { schoolId, packageId, addClass, details, testPayment = false } = input;
  const { idempotencyKey, ...pilotBody } = input;
  const token = await user.getIdToken();
  const response = await fetch("/api/enrolments", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(input.schemaVersion === 2 ? { "Idempotency-Key": idempotencyKey } : {}) },
    body: JSON.stringify(input.schemaVersion === 2 ? pilotBody : { schoolId, packageId, addClass, details, testPayment }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ReserveError(data.error ?? "serverError", data.fields);
  return data;
}

// The signed-in learner's open enrolment (reserved or active) with its payment, read under the Firestore rules that
// only let a learner see their own. `null` when they have none.
export async function fetchMyEnrolment(uid) {
  const db = getFirestore(firebaseApp);
  const snapshot = await getDocs(
    query(collection(db, "enrolments"), where("uid", "==", uid), where("status", "in", OPEN_STATUSES), limit(1))
  );
  if (snapshot.empty) return null;
  const docSnap = snapshot.docs[0];
  const [payments, lessons] = await Promise.all([
    getDocs(query(collection(db, "payments"), where("uid", "==", uid), where("enrolmentId", "==", docSnap.id))),
    getDocs(query(collection(db, "lessons"), where("uid", "==", uid), where("enrolmentId", "==", docSnap.id))),
  ]);
  return {
    id: docSnap.id,
    ...docSnap.data(),
    payment: payments.docs
      .map((payment) => ({ id: payment.id, ...payment.data() }))
      .find((payment) => payment.id === paymentId(docSnap.id)) ?? null,
    lessons: lessons.docs
      .map((lesson) => {
        const data = lesson.data();
        return { id: lesson.id, ...data, startsAt: data.startsAt?.toDate?.() ?? null };
      })
      .filter((lesson) => lesson.status !== "cancelled")
      .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0)),
  };
}

// { status: "loading" | "none" | "found" | "signedOut" | "error", enrolment }
// `enabled` lets a screen that was handed its enrolment (e.g. in tests) skip the lookup.
export function useMyEnrolment(fetcher = fetchMyEnrolment, enabled = true) {
  const auth = useOptionalAuth();
  const authStatus = auth?.status ?? "none";
  const uid = authStatus === "signedIn" ? auth.user.uid : null;
  const [state, setState] = useState({ status: "loading", enrolment: null });

  useEffect(() => {
    if (!enabled || authStatus === "none" || authStatus === "loading") return undefined;
    if (!uid) {
      setState({ status: "signedOut", enrolment: null });
      return undefined;
    }
    let cancelled = false;
    setState({ status: "loading", enrolment: null });
    const load = PILOT_BOOKING && fetcher === fetchMyEnrolment
      ? async () => {
          const token = await auth.user.getIdToken();
          const response = await fetch("/api/enrolments", { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
          if (!response.ok) throw new Error("serviceUnavailable");
          return (await response.json()).enrolment;
        }
      : () => fetcher(uid);
    load()
      .then((enrolment) => !cancelled && setState({ status: enrolment ? "found" : "none", enrolment }))
      .catch(() => !cancelled && setState({ status: "error", enrolment: null }));
    return () => {
      cancelled = true;
    };
  }, [authStatus, uid, fetcher, enabled]);

  return state;
}
