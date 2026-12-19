"use client";

import { LanguageProvider } from "@/lib/LanguageContext";
import AudienceTabs from "@/components/AudienceTabs";
import Footer from "@/components/Footer";

export default function MarketingLayout({ children }) {
  return (
    <LanguageProvider>
      <AudienceTabs />
      {children}
      <Footer />
    </LanguageProvider>
  );
}
