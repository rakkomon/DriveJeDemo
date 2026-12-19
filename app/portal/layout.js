import "./portal.css";
import StaffShell from "@/components/portal/StaffShell";
import { StaffProvider } from "@/lib/portal/StaffContext";

export const metadata = {
  title: "DriveJe School Portal",
  description: "School staff workspace for DriveJe.",
  icons: { icon: "/logo-icon.png" },
  robots: { index: false, follow: false },
};

// The school portal: its own sign-in and chrome, separate from the learner site and not linked from its menu.
export default function PortalLayout({ children }) {
  return (
    <StaffProvider><StaffShell>{children}</StaffShell></StaffProvider>
  );
}
