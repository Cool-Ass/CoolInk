import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentClient } from "@/lib/clientAuth";
import { getDepositInstructions } from "@/lib/depositSettings";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import BlikDeposit from "@/components/client/BlikDeposit";
export const dynamic = "force-dynamic";
const money = (cents: number) => (cents / 100).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
export default async function FlowPaymentsPage() {
  const client = await getCurrentClient(); if (!client) redirect("/app");
  const now = new Date();
  const [visits, entries, instructions] = await Promise.all([
    prisma.appointment.findMany({ where: { project: { clientId: client.id, clientArchivedAt: null, kind: "tattoo", status: { notIn: ["completed", "cancelled"] } }, endsAt: { gte: now }, status: { in: ["requested", "proposed", "confirmed"] }, depositStatus: "awaiting", depositAmount: { gt: 0 }, NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: now } } } } }, include: { project: { select: { id: true, title: true, kind: true, status: true } } }, orderBy: { startsAt: "asc" } }),
    prisma.loyaltyEntry.findMany({ where: { clientId: client.id, kind: "visit", voidedAt: null }, select: { id: true, paidCents: true, discountCents: true, voucherCents: true, createdAt: true, appointment: { select: { id: true, startsAt: true, project: { select: { id: true, title: true } } } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    getDepositInstructions(),
  ]);
  return <div className="studio-page"><header><p className="studio-eyebrow">TWOJE KONTO</p><h1 className="studio-page-title">Płatności</h1><p className="studio-page-description">Zadatki do wpłaty i zapisane rozliczenia sesji. Nie pobieramy płatności automatycznie.</p></header><section className="studio-panel space-y-3"><h2 className="text-lg font-semibold">Do wpłaty · {visits.length}</h2>{visits.map(visit => <article key={visit.id} className="space-y-2"><Link className="text-sm text-ink-gold" href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`}>{visit.project.title} · {formatCoolinkDateTime(visit.startsAt)}</Link><BlikDeposit visit={{ ...visit, projectKind: visit.project.kind, projectStatus: visit.project.status }} instructions={instructions} /></article>)}{!visits.length && <p className="text-sm text-ink-grey">Brak zadatków oczekujących na wpłatę.</p>}</section><section className="studio-panel space-y-3"><h2 className="text-lg font-semibold">Historia rozliczeń</h2>{entries.map(entry => <article className="flow-board-card" key={entry.id}><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">{entry.appointment?.project.title ?? "Wizyta"}</p><p className="text-xs text-ink-grey">{formatCoolinkDateTime(entry.createdAt)}</p></div><p className="font-semibold text-ink-gold">{money(entry.paidCents)}</p></div><p className="mt-2 text-xs text-ink-grey">Rabat: {money(entry.discountCents)} · Voucher: {money(entry.voucherCents)}</p>{entry.appointment && <Link className="studio-secondary-link mt-3" href={`/app/portal/projects?project=${entry.appointment.project.id}&appointment=${entry.appointment.id}`}>Szczegóły sesji</Link>}</article>)}{!entries.length && <p className="text-sm text-ink-grey">Brak zapisanych rozliczeń.</p>}{entries.length === 100 && <p className="text-xs text-ink-grey">Ostatnie 100 rozliczeń. Starsze sesje są dostępne w historii projektów.</p>}</section></div>;
}
