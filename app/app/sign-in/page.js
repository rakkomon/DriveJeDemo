import SignIn from "@/components/app/SignIn";
import { redirect } from "next/navigation";
import { DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = { title: "Sign in | DriveJe!" };

export default function SignInPage() {
  // The booking demo has no accounts.
  if (DEMO_SCHOOLS) redirect("/app");
  return <SignIn />;
}
