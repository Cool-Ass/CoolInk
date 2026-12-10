import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/adminApi";
import { clientBlockKey } from "@/lib/clientAccess";
import { isSameOrigin, rateLimit, tooManyRequests } from "@/lib/requestSecurity";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const access = await requireAdminApi("clients.delete");
  if (!access.ok) return access.response;
  if (access.admin.role !== "owner") return NextResponse.json({ error: "Tylko właściciel może zmienić dostęp." }, { status: 403 });
  const limit = await rateLimit(request, "client-access", 30, 15 * 60_000, access.admin.id);
  if (!limit.allowed) return tooManyRequests(limit);
  const body = await request.json().catch(() => null);
  if (typeof body?.blocked !== "boolean" || typeof body.expectedBlocked !== "boolean") return NextResponse.json({ error: "Nieprawidłowa zmiana dostępu." }, { status: 400 });
  const { id } = await params;
  try {
    await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"privacy:" + id}, 0))`;
      if (!await tx.client.findUnique({ where: { id }, select: { id: true } })) throw new Error("missing");
      const key = clientBlockKey(id);
      const current = Boolean(await tx.siteSetting.findUnique({ where: { key }, select: { key: true } }));
      if (current !== body.expectedBlocked) throw new Error("stale");
      if (body.blocked) await tx.siteSetting.upsert({ where: { key }, create: { key, value: "blocked" }, update: { value: "blocked" } });
      else await tx.siteSetting.deleteMany({ where: { key } });
      await tx.adminAuditLog.create({ data: { adminUserId: access.admin.id, action: body.blocked ? "client.blocked" : "client.unblocked", targetType: "Client", targetId: id, summary: body.blocked ? "Właściciel zablokował dostęp klienta do aplikacji i prywatnych plików." : "Właściciel odblokował konto klienta; ograniczenia związane z usuwaniem danych pozostają aktywne." } });
    });
    return NextResponse.json({ ok: true, blocked: body.blocked }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Stan konta zmienił się. Odśwież kartę klienta." }, { status: 409 }); }
}
