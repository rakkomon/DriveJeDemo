import CompareSchools from "@/components/app/CompareSchools";
import { getSchools } from "@/lib/app/schoolRepository";

export const metadata = { title: "Compare schools | DriveJe!" };

export default async function ComparePage() {
  return <CompareSchools schools={await getSchools()} />;
}
