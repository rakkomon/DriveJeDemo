import { notFound } from "next/navigation";
import SchoolDetail from "@/components/app/SchoolDetail";
import { getReviews, getSchool, getSchools } from "@/lib/app/schoolRepository";
import { nearbySchools } from "@/lib/app/schoolInfo";

export async function generateStaticParams() {
  return (await getSchools()).map((school) => ({ schoolId: school.id }));
}

export async function generateMetadata({ params }) {
  const { schoolId } = await params;
  const school = await getSchool(schoolId);
  return { title: school ? `${school.name} | DriveJe!` : "School not found | DriveJe!" };
}

export default async function SchoolPage({ params }) {
  const { schoolId } = await params;
  const school = await getSchool(schoolId);
  if (!school) notFound();
  const [schools, reviews] = await Promise.all([getSchools(), getReviews(schoolId)]);
  return <SchoolDetail school={school} nearby={nearbySchools(school, schools)} reviews={reviews} />;
}
