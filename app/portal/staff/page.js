import { redirect } from "next/navigation";

// Moved: this screen now lives at /portal/settings/staff.
export default function Page() { redirect("/portal/settings/staff"); }
