export const LANGUAGE_STORAGE_KEY = "driveje.language";
export const DEFAULT_LANGUAGE = "bm";

export function readStoredLanguage() {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === "en" || saved === "bm" ? saved : null;
  } catch {
    return null;
  }
}

export function writeStoredLanguage(language) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Language selection still works for the current page session.
  }
}
