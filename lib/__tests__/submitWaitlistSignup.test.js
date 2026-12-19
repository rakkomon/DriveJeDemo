import { submitWaitlistSignup } from "../submitWaitlistSignup";

const endpoint = "https://formspree.io/f/test123";
const values = { name: "Ada Lovelace", email: "ada@example.com", city: "Petaling Jaya" };

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test("posts the values to the given endpoint as JSON", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });

  await submitWaitlistSignup(values, endpoint);

  expect(global.fetch).toHaveBeenCalledWith(endpoint, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
});

test("resolves without throwing when the request succeeds", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });

  await expect(submitWaitlistSignup(values, endpoint)).resolves.toBeUndefined();
});

test("throws when the request fails", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });

  await expect(submitWaitlistSignup(values, endpoint)).rejects.toThrow(
    "Formspree request failed"
  );
});

test("throws when fetch itself rejects", async () => {
  global.fetch.mockRejectedValueOnce(new Error("network down"));

  await expect(submitWaitlistSignup(values, endpoint)).rejects.toThrow("network down");
});
