import { Inter, Manrope } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SiteLanguageProvider } from "@/lib/SiteLanguageContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Use the checked-in font to avoid Turbopack's intermittent Google-font query resolution failure.
// WOFF2 of PlusJakartaSans-variable.ttf (same wght 200–800 axis, ~66% smaller); licence in fonts/PlusJakartaSans-OFL.txt.
const plusJakartaSans = localFont({
  src: "./fonts/PlusJakartaSans-variable.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata = {
  title: "DriveJe!",
  description: "Preparing you for the road.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable} ${manrope.variable}`}>
      <body>
        <SiteLanguageProvider>{children}</SiteLanguageProvider>
      </body>
    </html>
  );
}
