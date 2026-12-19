import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Reviews from "../Reviews";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthTestProvider } from "@/lib/app/AuthContext";
import { reviewerName } from "@/lib/app/reviews";
import { findSchool } from "@/lib/app/schools";

const school = findSchool("ikmas");
const signedIn = { status: "signedIn", user: { uid: "u1" }, profile: { fullName: "Aiman Hakim" } };
const activeHere = { status: "found", enrolment: { id: "e1", schoolId: "ikmas", status: "active", packageName: "Standard", licenceClass: "D" } };

function renderReviews(props, auth = signedIn) {
  return render(
    <AppLanguageProvider initialLanguage="en">
      <AuthTestProvider value={auth}>
        <Reviews school={school} {...props} />
      </AuthTestProvider>
    </AppLanguageProvider>
  );
}

test("reviewer names are first name plus initial", () => {
  expect(reviewerName("Aiman Hakim bin Ali")).toBe("Aiman A.");
  expect(reviewerName("Siti")).toBe("Siti");
  expect(reviewerName("")).toBe("DriveJe learner");
});

test("with no reviews it explains who can review and shows the attributed Google rating", () => {
  renderReviews({ enrolmentState: { status: "none", enrolment: null } });
  expect(screen.getByRole("heading", { name: "No DriveJe reviews yet" })).toBeInTheDocument();
  expect(screen.getByText(/3.7 on Google from 177 reviews/)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Write a review" })).not.toBeInTheDocument();
});

test("only a learner enrolled at this school can write a review, once", async () => {
  const submit = jest.fn().mockImplementation(async (input) => ({
    id: input.enrolment.id,
    rating: input.rating,
    text: input.text,
    authorName: input.authorName,
    packageName: "Standard",
    licenceClass: "D",
    createdAt: { seconds: Math.floor(Date.now() / 1000) },
  }));
  renderReviews({ enrolmentState: activeHere, submit });

  fireEvent.click(screen.getByRole("button", { name: "Post review" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Pick a star rating.");

  fireEvent.click(screen.getByRole("button", { name: "4 stars" }));
  fireEvent.change(screen.getByLabelText("Your review"), { target: { value: "Patient instructor, clear circuit practice." } });
  fireEvent.click(screen.getByRole("button", { name: "Post review" }));

  expect(await screen.findByText("Thanks, your review is live.")).toBeInTheDocument();
  expect(submit.mock.calls[0][0]).toMatchObject({ uid: "u1", rating: 4, authorName: "Aiman H." });
  expect(screen.getByText("Patient instructor, clear circuit practice.")).toBeInTheDocument();
  expect(screen.getByText("From 1 DriveJe learners")).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("heading", { name: "Write a review" })).not.toBeInTheDocument());
});

test("a learner enrolled elsewhere, or only reserved, can't review", () => {
  renderReviews({ enrolmentState: { status: "found", enrolment: { ...activeHere.enrolment, schoolId: "pmkk" } } });
  expect(screen.queryByRole("heading", { name: "Write a review" })).not.toBeInTheDocument();
});
