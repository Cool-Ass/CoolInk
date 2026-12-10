import { beforeEach, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ access: vi.fn(), origin: vi.fn(), rate: vi.fn(), findClient: vi.fn(), findBlock: vi.fn(), upsert: vi.fn(), remove: vi.fn(), audit: vi.fn() }));
vi.mock("@/lib/adminApi", () => ({ requireAdminApi: m.access }));
vi.mock("@/lib/requestSecurity", () => ({ isSameOrigin: m.origin, rateLimit: m.rate, tooManyRequests: () => new Response(null, { status: 429 }) }));
vi.mock("@/lib/prisma", () => {
  const tx = { $executeRaw: vi.fn(), client: { findUnique: m.findClient }, siteSetting: { findUnique: m.findBlock, upsert: m.upsert, deleteMany: m.remove }, adminAuditLog: { create: m.audit } };
  return { prisma: { ...tx, $transaction: (fn: (value: typeof tx) => unknown) => fn(tx) } };
});
import { PATCH } from "../app/api/admin/clients/[id]/access/route";
const call = (data = { blocked: true, expectedBlocked: false }) => PATCH(new Request("https://coolink.test/api/admin/clients/client/access", { method: "PATCH", body: JSON.stringify(data) }), { params: Promise.resolve({ id: "client" }) });
beforeEach(() => { vi.clearAllMocks(); m.access.mockResolvedValue({ ok: true, admin: { id: "owner", role: "owner" } }); m.origin.mockReturnValue(true); m.rate.mockResolvedValue({ allowed: true }); m.findClient.mockResolvedValue({ id: "client" }); m.findBlock.mockResolvedValue(null); });
it.each(["manager", "artist", "receptionist"])("does not let %s change account access", async role => {
  m.access.mockResolvedValue({ ok: true, admin: { id: "other", role } });
  expect((await call()).status).toBe(403); expect(m.upsert).not.toHaveBeenCalled();
});
it("rejects cross-origin and stale actions", async () => {
  m.origin.mockReturnValue(false); expect((await call()).status).toBe(403);
  m.origin.mockReturnValue(true); m.findBlock.mockResolvedValue({ key: "blocked" }); expect((await call()).status).toBe(409);
  expect(m.upsert).not.toHaveBeenCalled();
});
it("audits owner blocking and unblocking without deleting customer records", async () => {
  expect((await call()).status).toBe(200);
  expect(m.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { key: "internal.clientBlock:client" } }));
  expect(m.audit.mock.calls[0][0].data.action).toBe("client.blocked");
  m.findBlock.mockResolvedValue({ key: "blocked" });
  expect((await call({ blocked: false, expectedBlocked: true })).status).toBe(200);
  expect(m.remove).toHaveBeenCalledWith({ where: { key: "internal.clientBlock:client" } });
});
