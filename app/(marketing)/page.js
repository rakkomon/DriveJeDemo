import Hero from "@/components/Hero";
import SelfWalkthrough from "@/components/SelfWalkthrough";
import FAQSection from "@/components/FAQSection";
import CredibilitySection from "@/components/CredibilitySection";
import CTASection from "@/components/CTASection";
import PhotoBand from "@/components/PhotoBand";

export default function Home() {
  return (
    <>
      <Hero />
      <SelfWalkthrough />
      <PhotoBand />
      <FAQSection />
      <CredibilitySection />
      <CTASection />
    </>
  );
}
