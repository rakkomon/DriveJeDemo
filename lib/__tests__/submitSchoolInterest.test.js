import { submitSchoolInterest } from "../submitSchoolInterest";

const endpoint = "https://formspree.io/f/school123";
const values = {
  schoolName: "Excellence Driving Academy",
  contactName: "Ahmad Zaki",
  phone: "012-3456789",
  email: "ahmad@excellencedriving.my",
  city: "Puchong",
};

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test("posts the values to the given endpoint as JSON", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });

  await submitSchoolInterest(values, endpoint);

  expect(global.fetch).toHaveBeenCalledWith(endpoint, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
});

test("resolves without throwing when the request succeeds", async () => {
  global.fetch.mockResolvedValueOnce({ ok: true });

  await expect(submitSchoolInterest(values, endpoint)).resolves.toBeUndefined();
});

test("throws when the request fails", async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });

  await expect(submitSchoolInterest(values, endpoint)).rejects.toThrow(
    "Formspree request failed"
  );
});
