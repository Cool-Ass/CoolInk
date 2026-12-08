import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";
import { requireAdminApi } from "@/lib/adminApi";
import { isSameOrigin } from "@/lib/requestSecurity";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const access = await requireAdminApi(); if (!access.ok) return access.response;
  await prisma.$transaction([
    prisma.adminUser.update({ where: { id: access.admin.id }, data: { sessionVersion: { increment: 1 } } }),
    prisma.adminAuditLog.create({ data: { adminUserId: access.admin.id, action: "session.logout", targetType: "AdminUser", targetId: access.admin.id, summary: "Wylogowano wszystkie sesje administratora." } }),
  ]);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
