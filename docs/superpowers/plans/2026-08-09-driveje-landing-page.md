# DriveJe! Waitlist Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy a single-page Next.js waitlist landing page for DriveJe! that collects signups (name, email, city) via Formspree, in English and Bahasa Malaysia, using the DriveJe! brand kit.

**Architecture:** A single Next.js (App Router, JavaScript) route (`/`) composed of presentational section components (Hero, Problem, Solution, Why, CTA, Footer). A small React Context (`LanguageContext`) holds the current language and a `t(key)` lookup against a flat bilingual content dictionary — no i18n library, this is a one-page site. The waitlist form is a single reusable `WaitlistForm` component (used in the Hero and repeated in the CTA section) that POSTs directly to a Formspree endpoint from the browser — no custom backend or database.

**Tech Stack:** Next.js 16 (App Router), React 19, JavaScript (no TypeScript), Tailwind CSS v4, Jest + React Testing Library, Formspree, deployed on Vercel.

## Global Constraints

- Language: JavaScript only, no TypeScript.
- Styling: Tailwind CSS (v4, CSS-first `@theme` config — no `tailwind.config.js`).
- Router: Next.js App Router.
- Brand colors: `#FFDD00` (primary yellow), `#FFDE59` (yellow light), `#FFED78` (yellow lighter), `#000000` (black), `#3B82F6` (blue accent).
- Brand fonts: Inter (body/primary), Plus Jakarta Sans (display/headline) — loaded via `next/font/google`, not the font files in `brand-assets/`.
- Waitlist form fields: name, email, city/area — no other fields, no public signup counter.
- Waitlist backend: Formspree only. No custom database or API route.
- Audience: student-facing content only. No B2B (driving schools) or investor content on this page.
- Languages: English and Bahasa Malaysia via a manual toggle, BM copy AI-drafted (flagged for native review later, not part of this plan).
- Deployment target: Vercel, initially on a `*.vercel.app` URL.
- All work happens on the `geraldo` branch in `~/DriveJeWebsite`.

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `next.config.mjs`
- Create: `jsconfig.json`
- Create: `postcss.config.mjs`
- Create: `.gitignore`
- Create: `app/layout.js`
- Create: `app/page.js`
- Create: `app/globals.css`

**Interfaces:**
- Consumes: nothing (first task)
- Produces: a buildable Next.js app at the repo root; `@/*` import alias resolving to the repo root (used by every later task's imports)

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "drivejewebsite",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "next": "^16.3.0",
    "react": "^19.2.8",
    "react-dom": "^19.2.8"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.3",
    "postcss": "^8.5.26",
    "tailwindcss": "^4.3.3"
  }
}
```

- [ ] **Step 2: Create `next.config.mjs`**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;
```

- [ ] **Step 3: Create `jsconfig.json`**

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

- [ ] **Step 4: Create `postcss.config.mjs`**

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

- [ ] **Step 5: Create `.gitignore`**

```
# dependencies
/node_modules

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store

# env files
.env*.local

# vercel
.vercel

# testing
/coverage
```

- [ ] **Step 6: Create `app/globals.css`**

```css
@import "tailwindcss";
```

- [ ] **Step 7: Create `app/layout.js`**

```jsx
export const metadata = {
  title: "DriveJe!",
  description: "Preparing you for the road.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 8: Create `app/page.js`**

```jsx
export default function Home() {
  return <main>DriveJe!</main>;
}
```

- [ ] **Step 9: Install dependencies**

Run: `cd ~/DriveJeWebsite && npm install`
Expected: installs without error, creates `package-lock.json` and `node_modules/`.

- [ ] **Step 10: Verify the app builds**

Run: `npm run build`
Expected: exits 0, output includes `Compiled successfully` and a route table showing `/`.

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json next.config.mjs jsconfig.json postcss.config.mjs .gitignore app
git commit -m "Scaffold Next.js app with Tailwind CSS v4"
```

---

## Task 2: Brand Foundations (Fonts, Colors, Logo Assets)

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.js`
- Create: `app/icon.png`
- Create: `public/logo-horizontal.png`
- Create: `public/logo-vertical.png`
- Create: `public/logo-icon.png`

**Interfaces:**
- Consumes: `app/layout.js`, `app/globals.css` from Task 1
- Produces: Tailwind utility classes `bg-brand-yellow`, `bg-brand-yellow-light`, `bg-brand-yellow-lighter`, `bg-brand-black`, `bg-brand-blue` (and matching `text-*`/`border-*` variants), plus `font-sans` (Inter) and `font-display` (Plus Jakarta Sans), available to every component created in later tasks. Static assets at `/logo-horizontal.png`, `/logo-vertical.png`, `/logo-icon.png` for `next/image`.

- [ ] **Step 1: Copy logo assets from `brand-assets/` into `public/` and `app/`**

```bash
cd ~/DriveJeWebsite
cp "brand-assets/HORIZONTAL (COLOURED).png" public/logo-horizontal.png
cp "brand-assets/VERTICAL (COLOURED).png" public/logo-vertical.png
cp "brand-assets/ICON (COLOURED).png" public/logo-icon.png
cp "brand-assets/ICON (COLOURED).png" app/icon.png
```

Expected: four new files exist under `public/` and `app/`.

- [ ] **Step 2: Add brand theme tokens to `app/globals.css`**

```css
@import "tailwindcss";

@theme {
  --color-brand-yellow: #ffdd00;
  --color-brand-yellow-light: #ffde59;
  --color-brand-yellow-lighter: #ffed78;
  --color-brand-black: #000000;
  --color-brand-blue: #3b82f6;

  --font-sans: var(--font-inter);
  --font-display: var(--font-plus-jakarta-sans);
}

body {
  @apply bg-white text-brand-black font-sans;
}
```

- [ ] **Step 3: Load brand fonts in `app/layout.js`**

```jsx
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata = {
  title: "DriveJe!",
  description: "Preparing you for the road.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 4: Verify the app still builds and registers the favicon route**

Run: `npm run build`
Expected: exits 0, route table includes `/icon` alongside `/`.

- [ ] **Step 5: Commit**

```bash
git add app/globals.css app/layout.js app/icon.png public
git commit -m "Add DriveJe brand colors, fonts, and logo assets"
```

---

## Task 3: Testing Harness, Content Dictionary, and Language Context

**Files:**
- Modify: `package.json`
- Create: `jest.config.mjs`
- Create: `jest.setup.js`
- Create: `lib/content.js`
- Create: `lib/LanguageContext.js`
- Test: `lib/__tests__/LanguageContext.test.js`

**Interfaces:**
- Consumes: nothing beyond the scaffold from Task 1
- Produces:
  - `content` — named export from `lib/content.js`, shape `{ en: { [key: string]: string }, bm: { [key: string]: string } }`
  - `LanguageProvider({ children, initialLanguage = "en" })` — named export from `lib/LanguageContext.js`
  - `useLanguage()` — named export from `lib/LanguageContext.js`, returns `{ language: "en" | "bm", toggleLanguage: () => void, t: (key: string) => string }`
  - Every component built in Tasks 4–12 must be rendered inside a `LanguageProvider` (directly or via an ancestor) to call `useLanguage()`.

- [ ] **Step 1: Add test dependencies to `package.json`**

Modify the `devDependencies` block to:

```json
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.3",
    "@testing-library/jest-dom": "^7.0.0",
    "@testing-library/react": "^16.3.2",
    "@testing-library/user-event": "^14.6.3",
    "jest": "^30.4.2",
    "jest-environment-jsdom": "^30.4.1",
    "postcss": "^8.5.26",
    "tailwindcss": "^4.3.3"
  }
```

Run: `npm install`
Expected: installs without error.

- [ ] **Step 2: Create `jest.config.mjs`**

```js
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const customJestConfig = {
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testEnvironment: "jsdom",
};

export default createJestConfig(customJestConfig);
```

- [ ] **Step 3: Create `jest.setup.js`**

```js
import "@testing-library/jest-dom";
```

- [ ] **Step 4: Write the failing test for `lib/content.js` and `lib/LanguageContext.js`**

Create `lib/__tests__/LanguageContext.test.js`:

```jsx
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "../LanguageContext";

function TestConsumer() {
  const { language, toggleLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="language">{language}</span>
      <span data-testid="translated">{t("hero.headline")}</span>
      <button onClick={toggleLanguage}>toggle</button>
    </div>
  );
}

test("defaults to English", () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  expect(screen.getByTestId("language")).toHaveTextContent("en");
  expect(screen.getByTestId("translated")).toHaveTextContent(
    "Find a driving school. Book a lesson. All in one place."
  );
});

test("toggles to Bahasa Malaysia and back", () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByText("toggle"));
  expect(screen.getByTestId("language")).toHaveTextContent("bm");
  expect(screen.getByTestId("translated")).toHaveTextContent(
    "Cari sekolah memandu. Tempah kelas. Semuanya dalam satu aplikasi."
  );

  fireEvent.click(screen.getByText("toggle"));
  expect(screen.getByTestId("language")).toHaveTextContent("en");
});

test("respects an initialLanguage override", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <TestConsumer />
    </LanguageProvider>
  );

  expect(screen.getByTestId("language")).toHaveTextContent("bm");
});

test("throws when used outside a LanguageProvider", () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});

  function BrokenConsumer() {
    useLanguage();
    return null;
  }

  expect(() => render(<BrokenConsumer />)).toThrow(
    "useLanguage must be used within a LanguageProvider"
  );

  consoleError.mockRestore();
});
```

- [ ] **Step 5: Run the test to verify it fails**

Run: `npx jest lib/__tests__/LanguageContext.test.js`
Expected: FAIL — `Cannot find module '../LanguageContext'` (neither `lib/content.js` nor `lib/LanguageContext.js` exist yet).

- [ ] **Step 6: Create `lib/content.js`**

```js
export const content = {
  en: {
    "brand.name": "DriveJe!",
    "brand.tagline": "Preparing you for the road.",

    "hero.eyebrow": "Coming soon",
    "hero.headline": "Find a driving school. Book a lesson. All in one place.",
    "hero.subheadline":
      "Malaysia's first one-stop platform for getting your driving licence — no more calling around, no more guessing prices.",
    "hero.formTitle": "Join the waitlist",
    "hero.formSubtitle": "Be the first to know when DriveJe! launches in your area.",

    "form.nameLabel": "Full name",
    "form.namePlaceholder": "Your name",
    "form.emailLabel": "Email",
    "form.emailPlaceholder": "you@example.com",
    "form.cityLabel": "City / area",
    "form.cityPlaceholder": "e.g. Petaling Jaya",
    "form.submit": "Join the waitlist",
    "form.submitting": "Joining...",
    "form.success": "You're on the list! We'll email you when DriveJe! launches.",
    "form.error": "Something went wrong. Please try again.",

    "problem.title": "Getting a driving licence in Malaysia is complicated.",
    "problem.subtitle": "And no one has simplified it — until now.",
    "problem.stat1Value": "0",
    "problem.stat1Label": "discovery platforms",
    "problem.stat1Detail": "Traditionally done through Google and word-of-mouth",
    "problem.stat2Value": ">22%",
    "problem.stat2Label": "agent mark-up price",
    "problem.stat2Detail": "Based on contacting 19 driving schools and 8 agents",
    "problem.stat3Value": "2 weeks",
    "problem.stat3Label": "average booking process",
    "problem.stat3Detail": "Up to a month just to secure a class slot",

    "solution.title": "One app. Every step of the journey.",
    "solution.discoverTitle": "Discover",
    "solution.discoverDetail": "Search and compare driving schools near you",
    "solution.reviewTitle": "Review",
    "solution.reviewDetail": "Read and write legitimate reviews",
    "solution.payTitle": "Pay",
    "solution.payDetail": "Pay securely through the app",
    "solution.bookTitle": "Book",
    "solution.bookDetail": "Lessons synced with each school's schedule",
    "solution.transparentTitle": "Transparent",
    "solution.transparentDetail": "No hidden fees — all info provided upfront",
    "solution.complyTitle": "Comply",
    "solution.complyDetail": "Aligned with JPJ regulations",

    "why.title": "Why DriveJe!",
    "why.point1Title": "Built for trust",
    "why.point1Detail":
      'JPJ has repeatedly warned against fake driving schools and illegal "Kopi-O" licences. Every school on DriveJe! is verified.',
    "why.point2Title": "Fair pricing",
    "why.point2Detail":
      "DriveJe! charges a 10% platform fee — compared to an average 22% mark-up from driving agents, for the same service.",

    "ctaRepeat.title": "Don't miss the launch",
    "ctaRepeat.subtitle": "Join hundreds of future drivers getting ready for the road.",

    "footer.contactLabel": "Contact",
    "footer.rights": "All rights reserved.",
  },
  bm: {
    "brand.name": "DriveJe!",
    "brand.tagline": "Sedia untuk ke jalan raya.",

    "hero.eyebrow": "Akan datang",
    "hero.headline": "Cari sekolah memandu. Tempah kelas. Semuanya dalam satu aplikasi.",
    "hero.subheadline":
      "Platform pertama Malaysia yang menggabungkan semua langkah untuk mendapatkan lesen memandu — tiada lagi telefon sana-sini, tiada lagi teka-teki harga.",
    "hero.formTitle": "Sertai senarai tunggu",
    "hero.formSubtitle": "Jadi antara yang pertama tahu apabila DriveJe! dilancarkan di kawasan anda.",

    "form.nameLabel": "Nama penuh",
    "form.namePlaceholder": "Nama anda",
    "form.emailLabel": "E-mel",
    "form.emailPlaceholder": "anda@contoh.com",
    "form.cityLabel": "Bandar / kawasan",
    "form.cityPlaceholder": "cth. Petaling Jaya",
    "form.submit": "Sertai senarai tunggu",
    "form.submitting": "Menghantar...",
    "form.success": "Anda telah didaftarkan! Kami akan e-mel anda apabila DriveJe! dilancarkan.",
    "form.error": "Ada ralat berlaku. Sila cuba lagi.",

    "problem.title": "Mendapatkan lesen memandu di Malaysia adalah rumit.",
    "problem.subtitle": "Dan tiada siapa yang memudahkannya — sehingga sekarang.",
    "problem.stat1Value": "0",
    "problem.stat1Label": "platform carian",
    "problem.stat1Detail": "Selama ini dilakukan melalui Google dan mulut ke mulut",
    "problem.stat2Value": ">22%",
    "problem.stat2Label": "markup harga ejen",
    "problem.stat2Detail": "Berdasarkan hubungan dengan 19 sekolah memandu dan 8 ejen",
    "problem.stat3Value": "2 minggu",
    "problem.stat3Label": "purata proses tempahan",
    "problem.stat3Detail": "Sehingga sebulan hanya untuk dapatkan slot kelas",

    "solution.title": "Satu aplikasi. Setiap langkah perjalanan anda.",
    "solution.discoverTitle": "Cari",
    "solution.discoverDetail": "Cari dan bandingkan sekolah memandu berhampiran anda",
    "solution.reviewTitle": "Ulasan",
    "solution.reviewDetail": "Baca dan tulis ulasan yang sahih",
    "solution.payTitle": "Bayar",
    "solution.payDetail": "Bayar dengan selamat melalui aplikasi",
    "solution.bookTitle": "Tempah",
    "solution.bookDetail": "Kelas diselaraskan dengan jadual setiap sekolah",
    "solution.transparentTitle": "Telus",
    "solution.transparentDetail": "Tiada caj tersembunyi — semua maklumat diberikan awal",
    "solution.complyTitle": "Patuh",
    "solution.complyDetail": "Selaras dengan peraturan JPJ",

    "why.title": "Kenapa DriveJe!",
    "why.point1Title": "Dibina atas kepercayaan",
    "why.point1Detail":
      'JPJ telah berulang kali memberi amaran mengenai sekolah memandu palsu dan lesen "Kopi-O" yang menyalahi undang-undang. Setiap sekolah di DriveJe! telah disahkan.',
    "why.point2Title": "Harga yang adil",
    "why.point2Detail":
      "DriveJe! mengenakan yuran platform sebanyak 10% — berbanding purata markup 22% oleh ejen memandu, untuk perkhidmatan yang sama.",

    "ctaRepeat.title": "Jangan lepaskan pelancaran",
    "ctaRepeat.subtitle": "Sertai ratusan bakal pemandu yang bersedia untuk ke jalan raya.",

    "footer.contactLabel": "Hubungi",
    "footer.rights": "Hak cipta terpelihara.",
  },
};
```

- [ ] **Step 7: Create `lib/LanguageContext.js`**

```jsx
"use client";

import { createContext, useContext, useState } from "react";
import { content } from "./content";

const LanguageContext = createContext(null);

export function LanguageProvider({ children, initialLanguage = "en" }) {
  const [language, setLanguage] = useState(initialLanguage);

  function toggleLanguage() {
    setLanguage((prev) => (prev === "en" ? "bm" : "en"));
  }

  function t(key) {
    return content[language][key] ?? key;
  }

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
```

- [ ] **Step 8: Run the test to verify it passes**

Run: `npx jest lib/__tests__/LanguageContext.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json jest.config.mjs jest.setup.js lib
git commit -m "Add Jest/RTL harness, bilingual content dictionary, and LanguageContext"
```

---

## Task 4: Language Toggle Component

**Files:**
- Create: `components/LanguageToggle.js`
- Test: `components/__tests__/LanguageToggle.test.js`

**Interfaces:**
- Consumes: `useLanguage()` from `lib/LanguageContext.js` (Task 3)
- Produces: default export `LanguageToggle` — a button with no props, used by `Footer` (Task 11)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/LanguageToggle.test.js`:

```jsx
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import LanguageToggle from "../LanguageToggle";

function renderToggle(initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <LanguageToggle />
    </LanguageProvider>
  );
}

test("shows BM as the target language when starting in English", () => {
  renderToggle("en");
  expect(screen.getByRole("button")).toHaveTextContent("BM");
});

test("switches label after a click, starting from Bahasa Malaysia", () => {
  renderToggle("bm");
  const button = screen.getByRole("button");
  expect(button).toHaveTextContent("EN");

  fireEvent.click(button);
  expect(button).toHaveTextContent("BM");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/LanguageToggle.test.js`
Expected: FAIL — `Cannot find module '../LanguageToggle'`.

- [ ] **Step 3: Create `components/LanguageToggle.js`**

```jsx
"use client";

import { useLanguage } from "@/lib/LanguageContext";

export default function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label="Toggle language"
      className="rounded-full border border-brand-black px-4 py-1 text-sm font-semibold"
    >
      {language === "en" ? "BM" : "EN"}
    </button>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/LanguageToggle.test.js`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add components/LanguageToggle.js components/__tests__/LanguageToggle.test.js
git commit -m "Add LanguageToggle component"
```

---

## Task 5: Waitlist Form Component

**Files:**
- Create: `components/WaitlistForm.js`
- Test: `components/__tests__/WaitlistForm.test.js`

**Interfaces:**
- Consumes: `useLanguage()` from `lib/LanguageContext.js` (Task 3); reads `process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT` at submit time
- Produces: default export `WaitlistForm` — no props, used by `Hero` (Task 6) and `CTASection` (Task 10). Uses React's `useId()` internally so multiple instances on one page never share DOM ids.

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/WaitlistForm.test.js`:

```jsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import WaitlistForm from "../WaitlistForm";

function renderForm() {
  return render(
    <LanguageProvider>
      <WaitlistForm />
    </LanguageProvider>
  );
}

function fillForm() {
  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "Ada Lovelace" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ada@example.com" },
  });
  fireEvent.change(screen.getByLabelText("City / area"), {
    target: { value: "Petaling Jaya" },
  });
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT = "https://formspree.io/f/test123";
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test("renders name, email, and city fields", () => {
  renderForm();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByLabelText("City / area")).toBeInTheDocument();
});

test("submits form values to the Formspree endpoint and shows a success message", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Join the waitlist" }));

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("You're on the list!")
  );

  expect(global.fetch).toHaveBeenCalledWith(
    "https://formspree.io/f/test123",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        name: "Ada Lovelace",
        email: "ada@example.com",
        city: "Petaling Jaya",
      }),
    })
  );
});

test("shows an error message when the request fails", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });
  renderForm();
  fillForm();

  fireEvent.click(screen.getByRole("button", { name: "Join the waitlist" }));

  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong")
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/WaitlistForm.test.js`
Expected: FAIL — `Cannot find module '../WaitlistForm'`.

- [ ] **Step 3: Create `components/WaitlistForm.js`**

```jsx
"use client";

import { useId, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";

export default function WaitlistForm() {
  const { t } = useLanguage();
  const id = useId();
  const [status, setStatus] = useState("idle");
  const [formValues, setFormValues] = useState({ name: "", email: "", city: "" });

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("submitting");

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(formValues),
      });

      if (!response.ok) {
        throw new Error("Formspree request failed");
      }

      setStatus("success");
      setFormValues({ name: "", email: "", city: "" });
    } catch (error) {
      setStatus("error");
    }
  }

  if (status === "success") {
    return <p role="status">{t("form.success")}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor={`${id}-name`}>{t("form.nameLabel")}</label>
        <input
          id={`${id}-name`}
          name="name"
          type="text"
          placeholder={t("form.namePlaceholder")}
          value={formValues.name}
          onChange={handleChange}
          required
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor={`${id}-email`}>{t("form.emailLabel")}</label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          placeholder={t("form.emailPlaceholder")}
          value={formValues.email}
          onChange={handleChange}
          required
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor={`${id}-city`}>{t("form.cityLabel")}</label>
        <input
          id={`${id}-city`}
          name="city"
          type="text"
          placeholder={t("form.cityPlaceholder")}
          value={formValues.city}
          onChange={handleChange}
          required
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
        />
      </div>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-lg bg-brand-black py-2 font-semibold text-white disabled:opacity-60"
      >
        {status === "submitting" ? t("form.submitting") : t("form.submit")}
      </button>

      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {t("form.error")}
        </p>
      )}
    </form>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/WaitlistForm.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add components/WaitlistForm.js components/__tests__/WaitlistForm.test.js
git commit -m "Add WaitlistForm component with Formspree submission"
```

---

## Task 6: Hero Section

**Files:**
- Create: `components/Hero.js`
- Test: `components/__tests__/Hero.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3), `WaitlistForm` default export (Task 5)
- Produces: default export `Hero` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/Hero.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import Hero from "../Hero";

test("renders the headline, subheadline, and waitlist form", () => {
  render(
    <LanguageProvider>
      <Hero />
    </LanguageProvider>
  );

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Find a driving school. Book a lesson. All in one place.",
    })
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Malaysia's first one-stop platform/)
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/Hero.test.js`
Expected: FAIL — `Cannot find module '../Hero'`.

- [ ] **Step 3: Create `components/Hero.js`**

```jsx
"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import WaitlistForm from "./WaitlistForm";

export default function Hero() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-yellow px-6 py-16 md:px-12">
      <Image src="/logo-horizontal.png" alt="DriveJe!" width={220} height={64} priority />

      <p className="mt-6 text-sm font-semibold uppercase tracking-wide">
        {t("hero.eyebrow")}
      </p>
      <h1 className="mt-2 max-w-3xl font-display text-4xl font-extrabold md:text-6xl">
        {t("hero.headline")}
      </h1>
      <p className="mt-4 max-w-xl text-lg">{t("hero.subheadline")}</p>

      <div className="mt-8 max-w-md rounded-2xl bg-white p-6">
        <h2 className="font-display text-xl font-bold">{t("hero.formTitle")}</h2>
        <p className="mt-1 text-sm text-neutral-600">{t("hero.formSubtitle")}</p>
        <div className="mt-4">
          <WaitlistForm />
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/Hero.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/Hero.js components/__tests__/Hero.test.js
git commit -m "Add Hero section"
```

---

## Task 7: Problem Section

**Files:**
- Create: `components/ProblemSection.js`
- Test: `components/__tests__/ProblemSection.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3)
- Produces: default export `ProblemSection` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/ProblemSection.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import ProblemSection from "../ProblemSection";

test("renders the problem title and all three stats", () => {
  render(
    <LanguageProvider>
      <ProblemSection />
    </LanguageProvider>
  );

  expect(
    screen.getByText("Getting a driving licence in Malaysia is complicated.")
  ).toBeInTheDocument();
  expect(screen.getByText("0")).toBeInTheDocument();
  expect(screen.getByText("discovery platforms")).toBeInTheDocument();
  expect(screen.getByText(">22%")).toBeInTheDocument();
  expect(screen.getByText("2 weeks")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/ProblemSection.test.js`
Expected: FAIL — `Cannot find module '../ProblemSection'`.

- [ ] **Step 3: Create `components/ProblemSection.js`**

```jsx
"use client";

import { useLanguage } from "@/lib/LanguageContext";

const STATS = [
  {
    valueKey: "problem.stat1Value",
    labelKey: "problem.stat1Label",
    detailKey: "problem.stat1Detail",
  },
  {
    valueKey: "problem.stat2Value",
    labelKey: "problem.stat2Label",
    detailKey: "problem.stat2Detail",
  },
  {
    valueKey: "problem.stat3Value",
    labelKey: "problem.stat3Label",
    detailKey: "problem.stat3Detail",
  },
];

export default function ProblemSection() {
  const { t } = useLanguage();

  return (
    <section className="bg-white px-6 py-16 md:px-12">
      <h2 className="font-display text-3xl font-extrabold md:text-4xl">
        {t("problem.title")}
      </h2>
      <p className="mt-2 text-lg text-neutral-600">{t("problem.subtitle")}</p>

      <dl className="mt-10 grid gap-6 md:grid-cols-3">
        {STATS.map((stat) => (
          <div key={stat.labelKey} className="rounded-2xl bg-brand-yellow-lighter p-6">
            <dt className="font-display text-3xl font-extrabold">{t(stat.valueKey)}</dt>
            <dd className="mt-1 font-semibold">{t(stat.labelKey)}</dd>
            <dd className="mt-2 text-sm text-neutral-600">{t(stat.detailKey)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/ProblemSection.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/ProblemSection.js components/__tests__/ProblemSection.test.js
git commit -m "Add Problem section"
```

---

## Task 8: Solution Section

**Files:**
- Create: `components/SolutionSection.js`
- Test: `components/__tests__/SolutionSection.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3)
- Produces: default export `SolutionSection` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/SolutionSection.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import SolutionSection from "../SolutionSection";

test("renders the solution title and all six pillars", () => {
  render(
    <LanguageProvider>
      <SolutionSection />
    </LanguageProvider>
  );

  expect(
    screen.getByText("One app. Every step of the journey.")
  ).toBeInTheDocument();

  const pillars = ["Discover", "Review", "Pay", "Book", "Transparent", "Comply"];
  pillars.forEach((pillar) => {
    expect(screen.getByText(pillar)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/SolutionSection.test.js`
Expected: FAIL — `Cannot find module '../SolutionSection'`.

- [ ] **Step 3: Create `components/SolutionSection.js`**

```jsx
"use client";

import { useLanguage } from "@/lib/LanguageContext";

const PILLARS = [
  { titleKey: "solution.discoverTitle", detailKey: "solution.discoverDetail" },
  { titleKey: "solution.reviewTitle", detailKey: "solution.reviewDetail" },
  { titleKey: "solution.payTitle", detailKey: "solution.payDetail" },
  { titleKey: "solution.bookTitle", detailKey: "solution.bookDetail" },
  { titleKey: "solution.transparentTitle", detailKey: "solution.transparentDetail" },
  { titleKey: "solution.complyTitle", detailKey: "solution.complyDetail" },
];

export default function SolutionSection() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-yellow-lighter px-6 py-16 md:px-12">
      <h2 className="font-display text-3xl font-extrabold md:text-4xl">
        {t("solution.title")}
      </h2>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => (
          <div key={pillar.titleKey} className="rounded-2xl bg-white p-6">
            <h3 className="font-display text-xl font-bold">{t(pillar.titleKey)}</h3>
            <p className="mt-2 text-sm text-neutral-600">{t(pillar.detailKey)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/SolutionSection.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/SolutionSection.js components/__tests__/SolutionSection.test.js
git commit -m "Add Solution section"
```

---

## Task 9: Why DriveJe Section

**Files:**
- Create: `components/WhySection.js`
- Test: `components/__tests__/WhySection.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3)
- Produces: default export `WhySection` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/WhySection.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import WhySection from "../WhySection";

test("renders the trust and pricing points", () => {
  render(
    <LanguageProvider>
      <WhySection />
    </LanguageProvider>
  );

  expect(screen.getByText("Why DriveJe!")).toBeInTheDocument();
  expect(screen.getByText("Built for trust")).toBeInTheDocument();
  expect(screen.getByText("Fair pricing")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/WhySection.test.js`
Expected: FAIL — `Cannot find module '../WhySection'`.

- [ ] **Step 3: Create `components/WhySection.js`**

```jsx
"use client";

import { useLanguage } from "@/lib/LanguageContext";

const POINTS = [
  { titleKey: "why.point1Title", detailKey: "why.point1Detail" },
  { titleKey: "why.point2Title", detailKey: "why.point2Detail" },
];

export default function WhySection() {
  const { t } = useLanguage();

  return (
    <section className="bg-white px-6 py-16 md:px-12">
      <h2 className="font-display text-3xl font-extrabold md:text-4xl">
        {t("why.title")}
      </h2>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {POINTS.map((point) => (
          <div key={point.titleKey} className="rounded-2xl border border-neutral-200 p-6">
            <h3 className="font-display text-xl font-bold">{t(point.titleKey)}</h3>
            <p className="mt-2 text-sm text-neutral-600">{t(point.detailKey)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/WhySection.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/WhySection.js components/__tests__/WhySection.test.js
git commit -m "Add Why DriveJe section"
```

---

## Task 10: Repeated Waitlist CTA Section

**Files:**
- Create: `components/CTASection.js`
- Test: `components/__tests__/CTASection.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3), `WaitlistForm` default export (Task 5)
- Produces: default export `CTASection` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/CTASection.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import CTASection from "../CTASection";

test("renders the repeated CTA copy and a waitlist form", () => {
  render(
    <LanguageProvider>
      <CTASection />
    </LanguageProvider>
  );

  expect(screen.getByText("Don't miss the launch")).toBeInTheDocument();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/CTASection.test.js`
Expected: FAIL — `Cannot find module '../CTASection'`.

- [ ] **Step 3: Create `components/CTASection.js`**

```jsx
"use client";

import { useLanguage } from "@/lib/LanguageContext";
import WaitlistForm from "./WaitlistForm";

export default function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="bg-brand-black px-6 py-16 text-white md:px-12">
      <h2 className="font-display text-3xl font-extrabold md:text-4xl">
        {t("ctaRepeat.title")}
      </h2>
      <p className="mt-2 max-w-xl text-neutral-300">{t("ctaRepeat.subtitle")}</p>

      <div className="mt-8 max-w-md rounded-2xl bg-white p-6 text-brand-black">
        <WaitlistForm />
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/CTASection.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/CTASection.js components/__tests__/CTASection.test.js
git commit -m "Add repeated waitlist CTA section"
```

---

## Task 11: Footer

**Files:**
- Create: `components/Footer.js`
- Test: `components/__tests__/Footer.test.js`

**Interfaces:**
- Consumes: `useLanguage()` (Task 3), `LanguageToggle` default export (Task 4)
- Produces: default export `Footer` — no props, used by `app/page.js` (Task 12)

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/Footer.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import Footer from "../Footer";

test("renders the contact info and a language toggle", () => {
  render(
    <LanguageProvider>
      <Footer />
    </LanguageProvider>
  );

  expect(screen.getByText(/contact@driveje.my/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Toggle language" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest components/__tests__/Footer.test.js`
Expected: FAIL — `Cannot find module '../Footer'`.

- [ ] **Step 3: Create `components/Footer.js`**

```jsx
"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/LanguageContext";
import LanguageToggle from "./LanguageToggle";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="flex flex-col items-start gap-4 bg-white px-6 py-10 md:flex-row md:items-center md:justify-between md:px-12">
      <div className="flex items-center gap-4">
        <Image src="/logo-icon.png" alt="DriveJe!" width={40} height={40} />
        <div className="text-sm text-neutral-600">
          <p>
            {t("footer.contactLabel")}: contact@driveje.my
          </p>
          <p>
            © {new Date().getFullYear()} DriveJe! {t("footer.rights")}
          </p>
        </div>
      </div>
      <LanguageToggle />
    </footer>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest components/__tests__/Footer.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add components/Footer.js components/__tests__/Footer.test.js
git commit -m "Add Footer with language toggle"
```

---

## Task 12: Assemble the Page

**Files:**
- Modify: `app/page.js`
- Test: `app/__tests__/page.test.js`

**Interfaces:**
- Consumes: `LanguageProvider` (Task 3), `Hero` (Task 6), `ProblemSection` (Task 7), `SolutionSection` (Task 8), `WhySection` (Task 9), `CTASection` (Task 10), `Footer` (Task 11)
- Produces: default export `Home` from `app/page.js` — the full landing page, rendered at `/`

- [ ] **Step 1: Write the failing test**

Create `app/__tests__/page.test.js`:

```jsx
import { render, screen } from "@testing-library/react";
import Home from "../page";

test("renders every major section of the landing page", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(
    screen.getByText("Getting a driving licence in Malaysia is complicated.")
  ).toBeInTheDocument();
  expect(screen.getByText("One app. Every step of the journey.")).toBeInTheDocument();
  expect(screen.getByText("Why DriveJe!")).toBeInTheDocument();
  expect(screen.getByText("Don't miss the launch")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Toggle language" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest app/__tests__/page.test.js`
Expected: FAIL — rendered output does not contain the expected headings (page.js still just renders `<main>DriveJe!</main>` from Task 1).

- [ ] **Step 3: Replace `app/page.js`**

```jsx
"use client";

import { LanguageProvider } from "@/lib/LanguageContext";
import Hero from "@/components/Hero";
import ProblemSection from "@/components/ProblemSection";
import SolutionSection from "@/components/SolutionSection";
import WhySection from "@/components/WhySection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <LanguageProvider>
      <Hero />
      <ProblemSection />
      <SolutionSection />
      <WhySection />
      <CTASection />
      <Footer />
    </LanguageProvider>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest app/__tests__/page.test.js`
Expected: PASS, 1 test.

- [ ] **Step 5: Run the full test suite**

Run: `npm test`
Expected: all test files pass (Tasks 3–12), 0 failures.

- [ ] **Step 6: Verify the production build still succeeds**

Run: `npm run build`
Expected: exits 0, route table shows `/`, `/icon`.

- [ ] **Step 7: Commit**

```bash
git add app/page.js app/__tests__/page.test.js
git commit -m "Assemble full landing page from all sections"
```

---

## Task 13: Formspree Configuration and Vercel Deployment

This task has manual sub-steps that require your Formspree, Vercel, and (already-connected) GitHub accounts — a subagent cannot create third-party accounts on your behalf. If you're an agent executing this plan autonomously, complete Steps 1–2 and then stop and hand Steps 3–6 back to the user.

**Files:**
- Create: `.env.local.example`
- Modify: `.gitignore` (verify `.env*.local` is already excluded — it was added in Task 1)

**Interfaces:**
- Consumes: nothing new in code — this wires up the `NEXT_PUBLIC_FORMSPREE_ENDPOINT` value that `components/WaitlistForm.js` (Task 5) already reads
- Produces: a deployed, working site

- [ ] **Step 1: Create `.env.local.example`**

```
NEXT_PUBLIC_FORMSPREE_ENDPOINT=https://formspree.io/f/your-form-id
```

- [ ] **Step 2: Commit**

```bash
git add .env.local.example
git commit -m "Document the required Formspree environment variable"
git push
```

- [ ] **Step 3 (manual): Create the Formspree form**

Sign up at https://formspree.io, create a new form for the DriveJe! waitlist, and copy its endpoint URL (looks like `https://formspree.io/f/xxxxxxxx`).

- [ ] **Step 4 (manual): Test locally**

Create `.env.local` in `~/DriveJeWebsite` (this file is gitignored, do not commit it):

```
NEXT_PUBLIC_FORMSPREE_ENDPOINT=https://formspree.io/f/xxxxxxxx
```

Run: `npm run dev`, open `http://localhost:3000`, submit the waitlist form with real test data, and confirm the submission appears in the Formspree dashboard.

- [ ] **Step 5 (manual): Deploy to Vercel**

Either via the Vercel dashboard (import the `geraldorafaeleffendie/DriveJeWebsite` GitHub repo, set the `geraldo` branch as the production branch for now, or merge to `main` first per your team's workflow) or via the CLI:

```bash
npx vercel login
npx vercel link
npx vercel env add NEXT_PUBLIC_FORMSPREE_ENDPOINT
npx vercel --prod
```

When prompted for the env var value, paste the real Formspree endpoint from Step 3.

- [ ] **Step 6 (manual): Verify the deployed site**

Open the deployed `*.vercel.app` URL, submit the waitlist form, and confirm the submission shows up in Formspree.

---

## Follow-ups Not Covered by This Plan

- The Bahasa Malaysia copy in `lib/content.js` is AI-drafted. Have a native speaker (or your teammate `hardeezy`) review it before treating the site as launch-ready — per the design doc, this is a known gap, not a blocker.
- No public signup counter was built (explicitly out of scope per the design doc). If you decide you want one later, it needs its own design pass (Formspree's plan tiers, or switching to Task 13's Q13(b) architecture with a real database).
- Custom domain (`driveje.my`) attachment is a Vercel dashboard config step once the domain is purchased — no code changes needed.
