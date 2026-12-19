import RegistrationBanner from '@/components/app/RegistrationBanner';
import BookingClosed from "@/components/app/BookingClosed";
import BookingHeader from "@/components/app/BookingHeader";
import Footer from "@/components/Footer";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthProvider, GuestAuthProvider } from "@/lib/app/AuthContext";
import { LanguageProvider } from "@/lib/LanguageContext";
import { BOOKING_VISIBLE, DEMO_SCHOOLS } from "@/lib/launchDate";

export const metadata = {
  title: "Book a licence | DriveJe!",
  description: "Compare Malaysian driving schools on all-in prices and pay stage by stage.",
};

// While booking is switched off, every /app URL shows the holding page, so a shared or guessed link exposes
// nothing unfinished. The demo runs everyone as a guest.
export default function BookingLayout({ children }) {
  const Auth = DEMO_SCHOOLS ? GuestAuthProvider : AuthProvider;
  return (
    <LanguageProvider>
      <AppLanguageProvider>
        <Auth>
          <BookingHeader bookingOpen={BOOKING_VISIBLE} demo={DEMO_SCHOOLS} />
          <RegistrationBanner />
          <main>{BOOKING_VISIBLE ? children : <BookingClosed />}</main>
          <Footer />
        </Auth>
      </AppLanguageProvider>
    </LanguageProvider>
  );
}
