import { beforeEach, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ findUnique: vi.fn(), upsert: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { siteSetting: db } }));
import { clientSessionIsActive, revokeClientSession, verifiedClientSessionKey } from "../lib/clientSession";
const token = (session = "11111111-1111-4111-8111-111111111111", sub = "user") => `header.${Buffer.from(JSON.stringify({ session_id: session, sub })).toString("base64url")}.signature`;
beforeEach(() => { vi.clearAllMocks(); db.findUnique.mockResolvedValue(null); });
it("rejects malformed or mismatched verified identities", async () => {
  for (const value of ["bad", token("invalid"), token(undefined, "other")]) expect(await clientSessionIsActive(value, "user")).toBe(false);
  expect(db.findUnique).not.toHaveBeenCalled();
});
it("blocks all access-token versions of a revoked session while keeping another session active", async () => {
  const key = verifiedClientSessionKey(token(), "user");
  await revokeClientSession(token(), "user");
  expect(db.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { key } }));
  db.findUnique.mockImplementation(async ({ where }) => where.key === key ? { key } : null);
  expect(await clientSessionIsActive(token(), "user")).toBe(false);
  expect(await clientSessionIsActive(token("22222222-2222-4222-8222-222222222222"), "user")).toBe(true);
});
