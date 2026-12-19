import MockTest from "@/components/learning/MockTest";
import { getAllSections } from "@/lib/learning/practiceBank";

export const metadata = { title: "KPP Mock Test | DriveJe! Learning" };

export default function MockTestPage() {
  return <MockTest sections={getAllSections()} />;
}

