import Schedule from "@/components/app/Schedule";
import { redirect } from "next/navigation";
import { DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = { title: "My schedule | DriveJe!" };

export default function SchedulePage() {
  // The booking demo has no accounts.
  if (DEMO_SCHOOLS) redirect("/app");
  return <Schedule />;
}
