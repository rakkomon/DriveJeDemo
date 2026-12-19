// Import this module in server routes only. Send the explicit public projection to clients.
import sectionA from "./sectionA.json";
import sectionB from "./sectionB.json";
import sectionC from "./sectionC.json";
import { sectionCatalog } from "./catalog";
import { imageDescriptions } from "./images";

const sections = [sectionA, sectionB, sectionC];
function publicImage(image) {
  if (!image) return null;
  const src = typeof image === "string" ? image : image.src;
  if (!src && !image.required) return null;
  return { src: src || null, required: Boolean(image.required), alt: image.alt ?? imageDescriptions[src] ?? null };
}
function publicQuestion(q) {
  return {
    id: q.id, section: q.section, topic: q.topic, vehicle: q.vehicle, format: q.format,
    image: publicImage(q.image), prompt: q.prompt, correctOptionId: q.correctOptionId, explanation: q.explanation,
    options: q.options.map(o => ({ id: o.id, bm: o.bm, en: o.en, image: publicImage(o.image || (o.imageNeeded ? { required: true } : null)) })),
  };
}
export function getSection(id) {
  if (typeof id !== "string") return null;
  const data = sections.find(s => s.section.toLowerCase() === id.toLowerCase());
  if (!data) return null;
  return { ...sectionCatalog.find(s => s.section === data.section), questions: data.questions.map(publicQuestion) };
}
export function getAllSections() { return sectionCatalog.map(s => getSection(s.id)); }
export function getQuestion(id) { return getAllSections().flatMap(s => s.questions).find(q => q.id === id) ?? null; }
