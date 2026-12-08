import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Only call after Supabase has verified this access token and returned userId.
export function verifiedClientSessionKey(token: string, userId: string) {
  try {
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    if (claims.sub !== userId || typeof claims.session_id !== "string" || !/^[a-f0-9-]{36}$/i.test(claims.session_id)) return null;
    return `auth_revoked_session:${createHash("sha256").update(`${userId}:${claims.session_id}`).digest("hex")}`;
  } catch { return null; }
}

export async function clientSessionIsActive(token: string, userId: string) {
  const key = verifiedClientSessionKey(token, userId);
  if (!key) return false;
  return !await prisma.siteSetting.findUnique({ where: { key }, select: { key: true } });
}

export async function revokeClientSession(token: string, userId: string) {
  const key = verifiedClientSessionKey(token, userId);
  if (!key) throw new Error("Invalid verified session");
  await prisma.siteSetting.upsert({ where: { key }, create: { key, value: "revoked" }, update: { value: "revoked" } });
}
