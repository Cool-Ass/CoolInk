import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  access: vi.fn(),
  origin: vi.fn(),
  limit: vi.fn(),
  transaction: vi.fn(),
  lock: vi.fn(),
  read: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  audit: vi.fn(),
}));
vi.mock("@/lib/adminApi", () => ({ requireAdminApi: m.access }));
vi.mock("@/lib/requestSecurity", () => ({
  isSameOrigin: m.origin,
  rateLimit: m.limit,
  tooManyRequests: () => new Response(null, { status: 429 }),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: m.transaction } }));
import { PATCH } from "@/app/api/admin/team/[id]/route";
const updatedAt = new Date("2026-12-14T10:00:00Z");
const body = { role: "artist", expectedUpdatedAt: updatedAt.toISOString() };
const call = (data: unknown = body, id = "member") =>
  PATCH(
    new Request("https://studio.test/api/admin/team/member", { method: "PATCH", body: JSON.stringify(data) }),
    { params: Promise.resolve({ id }) },
  );
beforeEach(() => {
  vi.resetAllMocks();
  m.access.mockResolvedValue({ ok: true, admin: { id: "owner", role: "owner" } });
  m.origin.mockReturnValue(true);
  m.limit.mockResolvedValue({ allowed: true });
  m.read.mockImplementation(async ({ where }: { where: { id: string } }) =>
    where.id === "owner" ? { role: "owner" } : { role: "manager", updatedAt },
  );
  m.count.mockResolvedValue(2);
  m.update.mockResolvedValue({ count: 1 });
  m.transaction.mockImplementation(async (cb) =>
    cb({
      $executeRaw: m.lock,
      adminUser: { findUnique: m.read, count: m.count, updateMany: m.update },
      adminAuditLog: { create: m.audit },
    }),
  );
});
describe("owner-managed team roles", () => {
  it("revokes old sessions and audits the exact persisted role change", async () => {
    expect((await call()).status).toBe(200);
    expect(m.access).toHaveBeenCalledWith("settings.manage");
    expect(m.lock).toHaveBeenCalledOnce();
    expect(m.update).toHaveBeenCalledWith({
      where: { id: "member", updatedAt },
      data: { role: "artist", sessionVersion: { increment: 1 } },
    });
    expect(m.audit).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "team.role_changed",
        targetId: "member",
        metadata: JSON.stringify({ from: "manager", to: "artist" }),
      }),
    });
  });
  it.each([401, 403])("preserves authentication/permission denial %s", async (status) => {
    m.access.mockResolvedValue({ ok: false, response: new Response(null, { status }) });
    expect((await call()).status).toBe(status);
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("rejects cross-origin calls, rate limits, invalid roles and self-demotion", async () => {
    m.origin.mockReturnValue(false);
    expect((await call()).status).toBe(403);
    m.origin.mockReturnValue(true);
    m.limit.mockResolvedValue({ allowed: false });
    expect((await call()).status).toBe(429);
    m.limit.mockResolvedValue({ allowed: true });
    expect((await call({ ...body, role: "superuser" })).status).toBe(400);
    expect((await call(body, "owner")).status).toBe(409);
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("rechecks the caller under the team lock", async () => {
    m.read.mockResolvedValue({ role: "manager" });
    expect((await call()).status).toBe(403);
    expect(m.update).not.toHaveBeenCalled();
  });
  it("does not overwrite stale roles or race with another account change", async () => {
    expect((await call({ ...body, expectedUpdatedAt: "2026-12-13T10:00:00.000Z" })).status).toBe(409);
    expect(m.update).not.toHaveBeenCalled();
    m.update.mockResolvedValue({ count: 0 });
    expect((await call()).status).toBe(409);
    expect(m.audit).not.toHaveBeenCalled();
  });
  it("never removes the last owner or rewrites an unchanged role", async () => {
    m.read.mockResolvedValue({ role: "owner", updatedAt });
    m.count.mockResolvedValue(1);
    expect((await call()).status).toBe(409);
    expect(m.update).not.toHaveBeenCalled();
    expect((await call({ ...body, role: "owner" })).status).toBe(200);
    expect(m.audit).not.toHaveBeenCalled();
  });
});
