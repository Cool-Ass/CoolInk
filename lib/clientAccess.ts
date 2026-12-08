import { prisma } from "@/lib/prisma";
export const clientBlockKey = (id: string) => `internal.clientBlock:${id}`;
export async function isClientBlocked(id: string) {
  return Boolean(await prisma.siteSetting.findUnique({ where: { key: clientBlockKey(id) }, select: { key: true } }));
}
