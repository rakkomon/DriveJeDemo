import { fireEvent, render, screen, within } from "@testing-library/react";
import RoadSignsExperience from "../RoadSignsExperience";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import { createSignSession, roadSignPracticeContent as signs } from "@/lib/learning/roadSignPracticeContent";

beforeEach(()=>window.localStorage.clear());
const setup = mode => render(<LearningLanguageProvider initialLanguage="en"><RoadSignsExperience mode={mode}/></LearningLanguageProvider>);

test("sessions contain ten unique signs and four unique options with the answer",()=>{
  const session=createSignSession(signs,()=>0.4);
  expect(new Set(session.map(q=>q.sign.id)).size).toBe(10);
  session.forEach(q=>{expect(new Set(q.options.map(o=>o.id)).size).toBe(4);expect(q.options).toContain(q.sign);});
  expect(session.some(q=>q.options[0].id!==q.sign.id)).toBe(true);
});

test("identification hides the sign name, locks answers and finishes with review",()=>{
  setup("identify");fireEvent.click(screen.getByRole("button",{name:"Start 10 questions →"}));
  expect(screen.getByRole("img")).toHaveAttribute("alt","Sign to identify");
  for(let i=0;i<10;i++){
    fireEvent.click(within(screen.getByRole("group")).getAllByRole("button")[0]);
    expect(within(screen.getByRole("group")).getAllByRole("button")[1]).toBeDisabled();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow",String(i+1));
    expect(screen.getByRole("status")).toBeVisible();
    fireEvent.click(screen.getByRole("button",{name:i===9?"View results →":"Next question →"}));
  }
  expect(screen.getByRole("heading",{name:"Practice results"})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:"Try a new session"}));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
});

test("study mode reveals meaning and navigates without wrapping",()=>{
  setup("learn");expect(screen.getByRole("heading",{name:signs[0].nameEN})).toBeVisible();
  expect(screen.getByRole("button",{name:"Previous sign"})).toBeDisabled();
  for(let i=1;i<signs.length;i++)fireEvent.click(screen.getByRole("button",{name:"Next sign"}));
  expect(screen.getByRole("link",{name:"Start practice"})).toHaveAttribute("href","/learning/road-signs/practice?mode=identify");
});
