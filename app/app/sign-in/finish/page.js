import SignInFinish from "@/components/app/SignInFinish";
import { redirect } from "next/navigation";
import { DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = { title: "Signing in | DriveJe!" };

export default function SignInFinishPage() {
  // The booking demo has no accounts.
  if (DEMO_SCHOOLS) redirect("/app");
  return <SignInFinish />;
}
