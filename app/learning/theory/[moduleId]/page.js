import { notFound } from "next/navigation";
import TheoryModulePage from "@/components/learning/TheoryModulePage";
import { getChapterNotes } from "@/lib/learning/chapterNotes";
import {
  getAdjacentTheoryModules,
  getTheoryModuleById,
  getTheoryModules,
} from "@/lib/learning/learningContentService";

export function generateStaticParams() {
  return getTheoryModules().map((module) => ({ moduleId: module.id }));
}

export async function generateMetadata({ params }) {
  const { moduleId } = await params;
  const module = getTheoryModuleById(moduleId);
  return { title: module ? `${module.id} | DriveJe! Learning` : "Chapter not found | DriveJe!" };
}

export default async function TheoryModuleRoute({ params }) {
  const { moduleId } = await params;
  const module = getTheoryModuleById(moduleId);
  if (!module) notFound();
  const { previous, next } = getAdjacentTheoryModules(moduleId);
  const publicModule = { id: module.id, chapterNumber: module.chapterNumber, officialTitleBM: module.officialTitleBM, titleEN: module.titleEN };
  return <TheoryModulePage key={moduleId} module={publicModule} notes={getChapterNotes(moduleId)} previousModule={previous && { id: previous.id }} nextModule={next && { id: next.id }} />;
}

