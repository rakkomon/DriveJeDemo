import { notFound } from "next/navigation";
import EnrolFlow from "@/components/app/EnrolFlow";
import { getSchool } from "@/lib/app/schoolRepository";

export const metadata = { title: "Enrol | DriveJe!" };

export default async function EnrolPage({ params, searchParams }) {
  const { schoolId } = await params;
  const { package: packageId, addClass } = await searchParams;
  const school = await getSchool(schoolId);
  const pkg = school?.packages?.find((candidate) => candidate.id === packageId) ?? school?.packages?.[0];
  if (!school || !pkg) notFound();
  return <EnrolFlow school={school} pkg={pkg} addClass={addClass === "1"} />;
}
