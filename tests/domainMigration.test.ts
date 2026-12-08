import { afterEach, expect, it, vi } from "vitest";
import { appointmentIcs } from "../lib/calendarEvent";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), origin: vi.fn(), limit: vi.fn() }));
vi.mock("../lib/clientAuth", () => ({ supabaseAuth: mocks.auth }));
vi.mock("../lib/requestSecurity", () => ({
  isSameOrigin: mocks.origin, rateLimit: mocks.limit,
  setRateLimitHeaders: (response: Response) => response,
  tooManyRequests: () => new Response(null, { status: 429 }),
}));
import { POST } from "../app/api/client/auth/recover/route";
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

it("sends production recovery links to the new domain, even from the fallback host", async () => {
  vi.stubEnv("NODE_ENV", "production");
  mocks.origin.mockReturnValue(true);
  mocks.limit.mockResolvedValue({ allowed: true });
  mocks.auth.mockResolvedValue({});
  const response = await POST(new Request("https://cool-ink.vercel.app/api/client/auth/recover", {
    method: "POST", body: JSON.stringify({ email: "fixture@example.test" }),
  }));
  expect(response.status).toBe(200);
  expect(mocks.auth).toHaveBeenCalledWith(
    "/recover?redirect_to=https%3A%2F%2Fcoolinktattoo.studio%2Fapp%2Freset-password",
    expect.objectContaining({ method: "POST" }),
  );
});

it("keeps existing calendar UIDs stable so reimport does not duplicate appointments", () => {
  const ics = appointmentIcs({ id: "fixture-visit", startsAt: new Date("2026-12-06T09:00:00Z"), endsAt: new Date("2026-12-06T10:00:00Z") });
  expect(ics).toContain("UID:appointment-fixture-visit@coolinktattoo.pl\r\n");
});
