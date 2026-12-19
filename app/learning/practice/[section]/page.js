import { notFound } from "next/navigation";
import SectionPractice from "@/components/learning/SectionPractice";
import { getSection } from "@/lib/learning/practiceBank";

export function generateStaticParams() { return ["a", "b", "c"].map(section => ({ section })); }
export default async function PracticePage({ params }) {
  const { section } = await params;
  if (!["a", "b", "c"].includes(section)) notFound();
  return <SectionPractice key={section} section={getSection(section)} />;
}
