import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminApi";
import { ADMIN_ROLES, type AdminRole } from "@/lib/adminPermissions";
import { prisma } from "@/lib/prisma";
import { isSameOrigin, rateLimit, tooManyRequests } from "@/lib/requestSecurity";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const access = await requireAdminApi("settings.manage");
  if (!access.ok) return access.response;
  const limit = await rateLimit(request, "admin-team-role", 20, 15 * 60_000, access.admin.id);
  if (!limit.allowed) return tooManyRequests(limit);
  const { id } = await params;
  if (id === access.admin.id)
    return NextResponse.json({ error: "Własną rolę musi zmienić inny właściciel." }, { status: 409 });
  const body = await request.json().catch(() => null);
  if (
    !ADMIN_ROLES.includes(body?.role as AdminRole) ||
    typeof body?.expectedUpdatedAt !== "string" ||
    !Number.isFinite(Date.parse(body.expectedUpdatedAt))
  )
    return NextResponse.json({ error: "Nieprawidłowa rola lub wersja konta." }, { status: 400 });
  const outcome = await prisma.$transaction(async (tx) => {
    // Serialize role changes and recheck the caller after acquiring the lock.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(726146092)`;
    const actor = await tx.adminUser.findUnique({ where: { id: access.admin.id }, select: { role: true } });
    if (actor?.role !== "owner") return "forbidden";
    const current = await tx.adminUser.findUnique({ where: { id }, select: { role: true, updatedAt: true } });
    if (!current) return "missing";
    if (current.updatedAt.toISOString() !== body.expectedUpdatedAt) return "stale";
    if (current.role === body.role) return "unchanged";
    if (current.role === "owner" && (await tx.adminUser.count({ where: { role: "owner" } })) <= 1)
      return "last_owner";
    const updated = await tx.adminUser.updateMany({
      where: { id, updatedAt: current.updatedAt },
      data: { role: body.role, sessionVersion: { increment: 1 } },
    });
    if (updated.count !== 1) return "stale";
    await tx.adminAuditLog.create({
      data: {
        adminUserId: access.admin.id,
        action: "team.role_changed",
        targetType: "AdminUser",
        targetId: id,
        summary: "Zmieniono rolę członka zespołu i unieważniono jego sesje.",
        metadata: JSON.stringify({ from: current.role, to: body.role }),
      },
    });
    return "saved";
  });
  if (outcome === "forbidden")
    return NextResponse.json({ error: "Brak uprawnień właściciela." }, { status: 403 });
  if (outcome === "missing") return NextResponse.json({ error: "Nie znaleziono konta." }, { status: 404 });
  if (outcome === "stale")
    return NextResponse.json(
      { error: "Konto zmieniło się w międzyczasie. Odśwież stronę przed ponowną zmianą." },
      { status: 409 },
    );
  if (outcome === "last_owner")
    return NextResponse.json(
      { error: "Studio musi zachować co najmniej jednego właściciela." },
      { status: 409 },
    );
  return NextResponse.json({ ok: true });
}
