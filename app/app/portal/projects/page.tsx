import { visibleVisit } from "@/lib/flowVisits";
import { messageRecipient, visibleMessages } from "@/lib/messageVisibility";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { privateImageUrl } from "@/lib/privateMedia";
import { getCurrentClient } from "@/lib/clientAuth";
import { CLIENT_STATUS } from "@/lib/projectWorkflow";
import { getDepositInstructions } from "@/lib/depositSettings";
import ClientProjectCards from "@/components/client/ClientProjectCards";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ project?: string; appointment?: string; archive?: string }> }) {
  const query = await searchParams;
  const current = await getCurrentClient();
  if (!current) redirect("/app");
  const visible = visibleMessages(messageRecipient("client", current.id));

  const projects = await prisma.tattooProject.findMany({
    where: { clientId: current.id, clientArchivedAt: query.archive === "1" ? { not: null } : null },
    include: { appointments: { where: visibleVisit(new Date()), include: { voucher: { select: { amountCents: true, appliedCents: true, redeemedAt: true } }, loyaltyEntry: { select: { grossCents: true, paidCents: true, discountCents: true, voucherCents: true, voidedAt: true } } }, orderBy: { startsAt: "asc" } }, images: { where: { kind: "inspiration" }, orderBy: { createdAt: "asc" } }, activities: { where: { visibility: { in: ["client", "both"] } }, orderBy: { createdAt: "asc" }, take: 100 }, messages: { where: visible, include: { attachment: { select: { id: true, caption: true } } }, orderBy: { createdAt: "asc" }, take: 100 } },
    orderBy: { updatedAt: "desc" },
  });

  const depositInstructions = await getDepositInstructions();
  return <><nav className="mb-4 flex gap-4 text-sm" aria-label="Lista projektów"><Link href="/app/portal/projects" aria-current={query.archive !== "1" ? "page" : undefined}>Projekty</Link><Link href="/app/portal/projects?archive=1" aria-current={query.archive === "1" ? "page" : undefined}>Archiwum</Link></nav><ClientProjectCards key={`${query.archive || ""}:${query.project || ""}:${query.appointment || ""}`} depositInstructions={depositInstructions} archivedView={query.archive === "1"} initialProjectId={query.project} initialAppointmentId={query.appointment} projects={projects.map((project) => ({
    id: project.id,
    kind: project.kind,
    title: project.title,
    description: project.description,
    status: project.status,
    next: CLIENT_STATUS[project.status as keyof typeof CLIENT_STATUS]?.next ?? "Studio wróci z kolejnym krokiem.",
    estimatedSessionsMin: project.estimatedSessionsMin,
    estimatedSessionsMax: project.estimatedSessionsMax,
    sessionPriceCents: project.sessionPriceCents,
    estimatedPrice: project.estimatedPrice,
    estimatedPriceMax: project.estimatedPriceMax,
    finalPrice: project.finalPrice,
    depositStatus: project.depositStatus,
    depositAmount: project.depositAmount,
    depositAssignedAppointmentId: project.depositAssignedAppointmentId,
    appointments: project.appointments.map((item) => ({ id: item.id, startsAt: item.startsAt.toISOString(), endsAt: item.endsAt.toISOString(), status: item.status, serviceType: item.serviceType, price: item.price, voucherAmountCents: item.voucher?.amountCents ?? 0, voucherAppliedCents: item.voucher?.appliedCents ?? 0, voucherRequested: item.voucherRequested, settlement: item.loyaltyEntry && !item.loyaltyEntry.voidedAt ? { paidCents: item.loyaltyEntry.paidCents, discountCents: item.loyaltyEntry.discountCents, voucherCents: item.loyaltyEntry.voucherCents } : null, depositStatus: item.depositStatus, depositAmount: item.depositAmount, createdAt: item.createdAt.toISOString(), confirmationRequestedAt: item.confirmationRequestedAt?.toISOString() ?? null, clientConfirmedAt: item.clientConfirmedAt?.toISOString() ?? null })),
    images: project.images.map((image) => ({ id: image.id, url: privateImageUrl(image.id, "client", current.id), caption: image.caption, createdAt: image.createdAt.toISOString() })),
    messages: project.messages.map((message) => ({ id: message.id, author: message.author, body: message.body, createdAt: message.createdAt.toISOString(), readAt: message.readAt?.toISOString() ?? null, deliveredAt: message.deliveredAt?.toISOString() ?? null, attachment: message.attachment ? { id: message.attachment.id, caption: message.attachment.caption, url: privateImageUrl(message.attachment.id, "client", current.id) } : null })),
    activities: project.activities.map((activity) => ({ id: activity.id, type: activity.type, message: activity.message, createdAt: activity.createdAt.toISOString() })),
  }))} /></>;
}
