import { portalFetch, PORTAL_API_TIMEOUT_MS } from "../apiClient";
const timeout = () => Object.assign(new Error("timed out"), { name: "TimeoutError" });
test("a read that times out on a cold server is retried once and then succeeds", async () => {
  const fetchImpl = jest.fn().mockRejectedValueOnce(timeout()).mockResolvedValueOnce({ ok: true });
  expect((await portalFetch("/api/portal/exports", { method: "GET" }, { fetchImpl })).ok).toBe(true);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});
test("a read that keeps failing gives up after two attempts", async () => {
  const fetchImpl = jest.fn().mockRejectedValue(timeout());
  await expect(portalFetch("/api/portal/exports", {}, { fetchImpl })).rejects.toThrow("timed out");
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});
test("writes are never retried by the client", async () => {
  const fetchImpl = jest.fn().mockRejectedValue(timeout());
  await expect(portalFetch("/api/portal/payments", { method: "POST", body: "{}" }, { fetchImpl })).rejects.toThrow();
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});
test("server answers (even errors) are returned, not retried", async () => {
  const fetchImpl = jest.fn().mockResolvedValue({ ok: false, status: 503 });
  expect((await portalFetch("/x", { method: "GET" }, { fetchImpl })).status).toBe(503);
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});
test("each attempt carries a timeout signal, far longer than the old 15 seconds", async () => {
  expect(PORTAL_API_TIMEOUT_MS).toBeGreaterThanOrEqual(30000);
  const fetchImpl = jest.fn().mockResolvedValue({ ok: true });
  await portalFetch("/x", {}, { fetchImpl }); expect(fetchImpl.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
});
