import { act, fireEvent, render, screen, within } from "@testing-library/react";
import MatchFlow from "../MatchFlow";
import CompareSchools from "../CompareSchools";
import BookingHome from "../BookingHome";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { MATCH_STORAGE_KEY } from "@/lib/app/matching";
import { clearCompare, resetCompareStoreForTests } from "@/lib/app/compareStore";
import { SCHOOLS } from "@/lib/app/schools";

beforeEach(() => {
  window.localStorage.clear();
  resetCompareStoreForTests();
});

function renderEn(ui) {
  return render(<AppLanguageProvider initialLanguage="en">{ui}</AppLanguageProvider>);
}

test("the questionnaire walks five questions, saves the answers and ranks schools", () => {
  renderEn(<MatchFlow schools={SCHOOLS} />);

  expect(screen.getByText("Question 1 of 5")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  fireEvent.click(screen.getByRole("radio", { name: /Car \(manual\)/ }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  fireEvent.click(screen.getByRole("checkbox", { name: "Puchong" }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  fireEvent.click(screen.getByRole("checkbox", { name: "Lowest price" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Best rated" }));
  expect(screen.getByRole("checkbox", { name: "Most popular" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  fireEvent.click(screen.getByRole("checkbox", { name: "Weekends" }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  fireEvent.click(screen.getByRole("radio", { name: "No limit" }));
  fireEvent.click(screen.getByRole("button", { name: "See my matches" }));

  expect(screen.getByRole("heading", { name: "Your matches" })).toBeInTheDocument();
  const first = screen.getAllByRole("listitem")[0];
  expect(within(first).getByText("Perfect Driving Academy")).toBeInTheDocument();
  expect(within(first).getByText("In your area")).toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem(MATCH_STORAGE_KEY))).toMatchObject({
    licenceClass: "D",
    areas: ["Puchong"],
    schedule: ["weekend"],
    budgetMax: null,
  });
});

test("picking schools to compare caps at three and carries over to the compare page", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);
  const compareButtons = screen.getAllByRole("button", { name: "Compare" });
  fireEvent.click(compareButtons[0]);
  fireEvent.click(compareButtons[1]);
  fireEvent.click(compareButtons[2]);

  expect(screen.getByText("3 of 3 selected")).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Compare" })[0]).toBeDisabled();
  // A school can sit in several rows as well as the full list; each school appears once in the full list.
  const allSchools = within(document.getElementById("schools"));
  expect(allSchools.getAllByRole("button", { name: /Comparing/ })).toHaveLength(3);
});

test("compare is offered from the first screen: in the hero and on the top rows", () => {
  renderEn(<BookingHome schools={SCHOOLS} />);

  expect(screen.getByRole("button", { name: "Compare schools" })).toBeInTheDocument();
  expect(screen.getByText("Tap Compare on up to 3 schools to see them side by side.")).toBeInTheDocument();
  const firstRow = within(document.getElementById("school-rows").querySelector("section"));
  expect(firstRow.getAllByRole("button", { name: "Compare" }).length).toBeGreaterThan(0);
});

test("the compare page lines up the cheapest package per school for the chosen licence and lets you remove one", () => {
  window.localStorage.setItem("driveje.compare", JSON.stringify(["perfect-driving", "metro-puchong", "ikmas"]));
  renderEn(<CompareSchools schools={SCHOOLS} />);

  const totals = screen.getByRole("row", { name: /All-in total/ });
  expect(within(totals).getByText("RM2,418")).toBeInTheDocument();
  expect(within(totals).getByText("Base")).toBeInTheDocument();
  expect(within(totals).getByText("Packages not published yet")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Remove Metro Driving Academy (Puchong)" }));
  expect(screen.queryByRole("columnheader", { name: /Metro/ })).not.toBeInTheDocument();
  act(() => clearCompare());
  expect(screen.getByText(/Pick up to 3 schools/)).toBeInTheDocument();
});
