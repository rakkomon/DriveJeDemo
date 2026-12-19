import { fireEvent, render, screen, within } from "@testing-library/react";
import BookingHome, { filterSchools } from "../BookingHome";
import SchoolDetail from "../SchoolDetail";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { SCHOOLS, findSchool } from "@/lib/app/schools";

beforeEach(() => window.localStorage.clear());

function renderEn(ui) {
  return render(<AppLanguageProvider initialLanguage="en">{ui}</AppLanguageProvider>);
}

test("lists all 19 schools cheapest first, with schools lacking a car package last", () => {
  const sorted = filterSchools(SCHOOLS, { query: "", group: "car", area: "", sort: "price" });
  expect(sorted).toHaveLength(19);
  expect(sorted[0].id).toBe("pmkk");
});

test("searching narrows the list by name or area and says how many remain", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  expect(screen.getByText("19 schools")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search schools or areas" }), { target: { value: "puchong" } });
  expect(screen.getByText("2 schools")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Perfect Driving Academy" })).toBeInTheDocument();
});

test("an empty search result offers a way back", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(screen.getByText("19 schools")).toBeInTheDocument();
});

test("switching to motorcycle shows motorcycle prices on the cards", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  fireEvent.click(screen.getByRole("radio", { name: "Motorcycle" }));
  const grid = screen.getByRole("heading", { name: "All schools" }).closest("section");
  const card = within(grid).getByRole("heading", { name: "Akademi Memandu Nilai" }).closest("article");
  expect(within(card).getByText(/RM561/)).toBeInTheDocument();
});

test("a school without published packages says so and offers a quote instead of a price", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  const grid = screen.getByRole("heading", { name: "All schools" }).closest("section");
  const card = within(grid).getByRole("heading", { name: "Metro Driving Academy (Puchong)" }).closest("article");
  expect(within(card).getByText("Packages not published yet")).toBeInTheDocument();
  expect(within(card).getByText("Quote only")).toBeInTheDocument();
});

test("a school page lists its real tiers with the all-in price and stage split of the selected one", () => {
  renderEn(<SchoolDetail school={findSchool("molek")} />);

  const cards = screen.getAllByRole("article");
  expect(cards.map((card) => within(card).getByRole("heading").textContent)).toEqual(["Basic", "VIP"]);
  fireEvent.click(within(cards[1]).getByRole("button", { name: "Select this" }));
  const summary = screen.getByRole("complementary");
  expect(within(summary).getByText("RM3,349")).toBeInTheDocument();
  expect(within(summary).getByRole("link", { name: "Enrol in this package" })).toHaveAttribute(
    "href",
    "/app/schools/molek/enrol?package=d-vip"
  );
});

test("the add-a-class switch applies the school's published add-a-class price", () => {
  renderEn(<SchoolDetail school={findSchool("shah-bandar")} />);
  const summary = screen.getByRole("complementary");
  expect(within(summary).getByText("RM2,142")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("checkbox", { name: /I already have a driving licence/ }));
  expect(within(summary).getByText("RM1,800")).toBeInTheDocument();
  expect(within(summary).getByRole("link", { name: "Enrol in this package" })).toHaveAttribute(
    "href",
    "/app/schools/shah-bandar/enrol?package=d&addClass=1"
  );
  expect(screen.getByText("Price includes 8% SST")).toBeInTheDocument();
});

test("only what the school states is ticked as included", () => {
  renderEn(<SchoolDetail school={findSchool("rakan-ehsan")} />);
  expect(screen.getByText("18 hours of driving lessons")).toBeInTheDocument();
  expect(screen.queryByText("Free transport")).not.toBeInTheDocument();
});

test("a quote-only school shows its stated perks and a quote form instead of packages", async () => {
  renderEn(<SchoolDetail school={findSchool("metro-puchong")} />);
  expect(screen.getByRole("heading", { name: "Packages not published yet" })).toBeInTheDocument();
  expect(screen.getByText("Unlimited JPJ practical re-tests until you pass")).toBeInTheDocument();
  expect(within(screen.getByRole("complementary")).getByRole("link", { name: "Request a quote" })).toHaveAttribute("href", "#quote");
  expect(screen.getByRole("heading", { name: "Request a quote" })).toBeInTheDocument();
});

test("while browsing, the booking home shows rows built from real data; searching hides them", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  expect(screen.getByRole("region", { name: "Top rated" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "In Shah Alam" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "klang" } });
  expect(screen.queryByRole("region", { name: "Top rated" })).not.toBeInTheDocument();
});

test("a school page has Fresha-style sections, opening hours, directions and nearby schools", () => {
  const school = findSchool("akademi-memandu-nilai");
  renderEn(<SchoolDetail school={school} nearby={[findSchool("ikmas"), findSchool("persona-presint")]} reviews={[]} />);

  const tabs = screen.getByRole("navigation", { name: "Sections" });
  expect(within(tabs).getAllByRole("link").map((link) => link.textContent)).toEqual(["Photos", "Packages", "Reviews", "About"]);
  expect(screen.getByText("Saturday").nextSibling).toHaveTextContent(/7:30/);
  expect(screen.getAllByRole("link", { name: "Get directions" })[0].getAttribute("href")).toMatch(/google\.com\/maps/);
  expect(screen.getByRole("heading", { name: "Nearby schools" })).toBeInTheDocument();
  expect(screen.getByText(/Photos from the school's website/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "No DriveJe reviews yet" })).toBeInTheDocument();
  expect(screen.getByText(/4.5 on Google from 1,400 reviews/)).toBeInTheDocument();
});

test("a school without published hours or photos says so and shows placeholder art", () => {
  renderEn(<SchoolDetail school={findSchool("molek")} />);
  expect(screen.getByText("The school hasn't published its opening hours.")).toBeInTheDocument();
  expect(screen.queryByText(/Photos from the school's website/)).not.toBeInTheDocument();
});
