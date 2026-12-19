import MatchFlow from "@/components/app/MatchFlow";
import { getSchools } from "@/lib/app/schoolRepository";

export const metadata = { title: "Find my match | DriveJe!" };

export default async function MatchPage() {
  return <MatchFlow schools={await getSchools()} />;
}
