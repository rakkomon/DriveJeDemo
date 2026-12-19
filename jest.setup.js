import "@testing-library/jest-dom";

// Tests describe the real booking app; demo-mode tests pass the demo through props or demo school data instead.
process.env.NEXT_PUBLIC_DEMO_SCHOOLS = "false";

// The Firebase SDK talks to the network and needs browser APIs jsdom lacks. Tests never reach Firebase: account
// screens are rendered with AuthTestProvider, so these stubs only need to make the modules importable.
jest.mock("firebase/app", () => ({ getApps: () => [], getApp: () => ({}), initializeApp: () => ({}) }));
jest.mock("firebase/auth", () => ({}));
jest.mock("firebase/firestore/lite", () => ({ getFirestore: () => ({}), connectFirestoreEmulator: () => {} }));
