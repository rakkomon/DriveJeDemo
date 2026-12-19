"use client";

import { useSyncExternalStore } from "react";

// The schools a visitor has picked to compare, shared by every card, the compare bar and the compare page, and kept
// in localStorage so the selection survives moving between them.
export const COMPARE_STORAGE_KEY = "driveje.compare";
export const COMPARE_LIMIT = 3;

const EMPTY = [];
const listeners = new Set();
let cached = null;

function read() {
  if (cached) return cached;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COMPARE_STORAGE_KEY) ?? "[]");
    cached = Array.isArray(parsed) ? parsed.slice(0, COMPARE_LIMIT) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(ids) {
  cached = ids;
  try {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Comparing still works for this page view.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function toggleCompare(id) {
  const ids = read();
  if (ids.includes(id)) write(ids.filter((existing) => existing !== id));
  else if (ids.length < COMPARE_LIMIT) write([...ids, id]);
}

export function clearCompare() {
  write(EMPTY);
}

export function resetCompareStoreForTests() {
  cached = null;
}

export function useCompareIds() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
