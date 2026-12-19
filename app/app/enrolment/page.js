import StageDetails from "@/components/app/StageDetails";
import { redirect } from "next/navigation";
import { DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = { title: "My enrolment | DriveJe!" };

export default function EnrolmentPage() {
  // The booking demo has no accounts.
  if (DEMO_SCHOOLS) redirect("/app");
  return <StageDetails />;
}
