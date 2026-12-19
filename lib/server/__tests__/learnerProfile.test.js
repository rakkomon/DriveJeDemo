import { currentConsentVersion, saveLearnerProfile } from "../commands/learnerProfile";

const now = new Date("2026-11-22T09:59:59Z");
const nextWindow = Date.parse("2026-11-22T10:00:00Z") / 3_600_000;

function saveAgainstRateLimit(storedLimit) {
  const tx = {
    getAll: async () => [
      { exists: false },
      { data: () => storedLimit },
      { data: () => undefined },
    ],
    set: jest.fn(),
    create: jest.fn(),
  };
  const db = { doc: path => ({ path }), runTransaction: callback => callback(tx) };
  const result = saveLearnerProfile({
    db, now, actor: { uid: "learner", emailVerified: true },
    payload: { fullName: "Nur Aisyah", phone: "0123456789", consentVersion: currentConsentVersion() },
    idempotencyKey: "profile-save-key-1",
  });
  return { tx, result };
}

test("a delayed save counts against the newer rate window", async () => {
  const { tx, result } = saveAgainstRateLimit({ window: nextWindow, count: 19 });
  await expect(result).resolves.toEqual({ complete: true });
  expect(tx.set).toHaveBeenCalledWith(expect.objectContaining({ path: expect.stringMatching(/^rateLimits\//) }),
    { schoolId: null, window: nextWindow, count: 20 });
});

test("a delayed save cannot reset an exhausted newer rate window", async () => {
  const { tx, result } = saveAgainstRateLimit({ window: nextWindow, count: 20 });
  await expect(result).resolves.toEqual({ retryAfterSeconds: 3600 });
  expect(tx.set).not.toHaveBeenCalled();
  expect(tx.create).not.toHaveBeenCalled();
});
