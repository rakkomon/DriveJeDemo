import { redirect } from "next/navigation";

// Moved: this screen now lives at /portal/settings/vehicles.
export default function Page() { redirect("/portal/settings/vehicles"); }
