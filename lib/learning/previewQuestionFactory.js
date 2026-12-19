// Original practice wording, grounded in the user's KPP Gabungan extracts.
// Page ranges identify the extract, not an unverified exact printed page.
export function makePreview(number, lessons, sources, rows) {
  return {
    lessons: lessons.map(([title, body]) => ({ title, body })),
    questions: rows.map(([id, topic, question, options, correct, explanation, context, sourceKey]) => ({
      id: `bab${number}-${id}`, topic, question, options, correct, explanation,
      context: [context], ...sources[sourceKey],
      lastCheckedAt: "2026-09-23", reviewStatus: "source_checked_preview",
    })),
  };
}

export function extractSource(chapter, file, section, pages) {
  return { source: `KPP Bab ${chapter} · ${section}`, sourceFile: file, sourceSection: section, sourcePageRange: pages };
}
