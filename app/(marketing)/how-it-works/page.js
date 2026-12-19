import HowItWorksComparison from "@/components/HowItWorksComparison";
import CTASection from "@/components/CTASection";

export const metadata = {
  title: "How it works — DriveJe!",
  description:
    "See exactly how DriveJe! replaces weeks of Googling and WhatsApping driving schools with booking your first lesson in under a day.",
};

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorksComparison />
      <CTASection />
    </>
  );
}
