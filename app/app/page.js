import BookingHome from "@/components/app/BookingHome";
import { getSchools } from "@/lib/app/schoolRepository";

export default async function BookingHomePage() {
  return <BookingHome schools={await getSchools()} />;
}
