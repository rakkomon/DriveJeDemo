import LearningFooter from "@/components/learning/LearningFooter";
import LearningHeader from "@/components/learning/LearningHeader";
import LearningNavigation from "@/components/learning/LearningNavigation";
import LearningSectionPager from "@/components/learning/LearningSectionPager";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";

export const metadata = {
  title: "Learning | DriveJe!",
  description: "Prepare for your Malaysian KPP theory test with chapter practice, answer explanations and road-sign learning previews.",
};

export default function LearningLayout({ children }) {
  return (
    <LearningLanguageProvider>
      <div className="min-h-screen bg-[#FAF8F2] text-learning-text">
        <LearningHeader />
        <LearningNavigation />
        <main className="min-w-0">{children}<LearningSectionPager /></main>
        <LearningFooter />
      </div>
    </LearningLanguageProvider>
  );
}
