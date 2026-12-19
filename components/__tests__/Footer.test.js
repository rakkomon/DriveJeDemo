import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import Footer from "../Footer";

test("renders the contact info", () => {
  render(
    <LanguageProvider>
      <Footer />
    </LanguageProvider>
  );

  expect(screen.getByText(/contact@driveje.my/)).toBeInTheDocument();
});
