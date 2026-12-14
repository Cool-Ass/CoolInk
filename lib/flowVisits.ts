import type { Prisma } from "@prisma/client";

// Expired offers stop being actionable even before the reminder job releases them.
export function visibleVisit(now: Date): Prisma.AppointmentWhereInput {
  return { NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: now } } } } };
}

export function awaitingVisitDeposit(clientId: string, now: Date): Prisma.AppointmentWhereInput {
  return {
    ...visibleVisit(now),
    project: {
      clientId,
      clientArchivedAt: null,
      kind: "tattoo",
      status: { notIn: ["completed", "cancelled"] },
    },
    endsAt: { gte: now },
    OR: [{ serviceType: null }, { serviceType: "tattoo" }],
    status: { in: ["requested", "proposed", "confirmed"] },
    depositStatus: "awaiting",
    depositAmount: { gt: 0 },
  };
}
