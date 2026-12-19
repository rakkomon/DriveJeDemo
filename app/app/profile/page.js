import Account from "@/components/app/Account";
import { getSchools } from "@/lib/app/schoolRepository";
import { redirect } from "next/navigation";
import { DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = { title: "My account | DriveJe!" };

export default async function AccountPage() {
  // The booking demo has no accounts.
  if (DEMO_SCHOOLS) redirect("/app");
  return <Account schools={await getSchools()} />;
}
