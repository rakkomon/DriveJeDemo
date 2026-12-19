// Browser-side fetch for portal API calls.
// A cold development server compiles each API route on its first request, which can take longer than a few
// seconds; a short timeout then made Settings, Export and Pipeline look broken on first open. Reads are retried once
// after a timeout or network failure, and the timeout is generous. Writes are never retried here: they carry
// idempotency keys and the page decides whether to resend.
export const PORTAL_API_TIMEOUT_MS = 45000;
const transient = error => error?.name === "TimeoutError" || error?.name === "AbortError" || error instanceof TypeError;
export async function portalFetch(url, init = {}, { timeoutMs = PORTAL_API_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const attempts = (init.method || "GET") === "GET" ? 2 : 1;
  let last;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try { return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) }); }
    catch (error) { last = error; if (!transient(error) || attempt === attempts) throw error; }
  }
  throw last;
}
