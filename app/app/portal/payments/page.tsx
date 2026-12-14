import { awaitingVisitDeposit } from "@/lib/flowVisits";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentClient } from "@/lib/clientAuth";
import { getDepositInstructions } from "@/lib/depositSettings";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import BlikDeposit from "@/components/client/BlikDeposit";
export const dynamic = "force-dynamic";
const money = (cents: number) =>
  (cents / 100).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
export default async function FlowPaymentsPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/app");
  const now = new Date();
  const [visits, entries, paidDeposits, legacyDeposits, instructions] = await Promise.all([
    prisma.appointment.findMany({
      where: awaitingVisitDeposit(client.id, now),
      include: { project: { select: { id: true, title: true, kind: true, status: true } } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.loyaltyEntry.findMany({
      where: { clientId: client.id, kind: "visit", voidedAt: null },
      select: {
        id: true,
        paidCents: true,
        discountCents: true,
        voucherCents: true,
        createdAt: true,
        appointment: {
          select: {
            id: true,
            startsAt: true,
            project: { select: { id: true, title: true, clientArchivedAt: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.appointment.findMany({
      where: { project: { clientId: client.id }, depositStatus: "paid", depositAmount: { gt: 0 } },
      select: {
        id: true,
        startsAt: true,
        depositAmount: true,
        project: { select: { id: true, title: true, clientArchivedAt: true } },
      },
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
    }),
    prisma.tattooProject.findMany({
      where: {
        clientId: client.id,
        depositAssignedAppointmentId: null,
        depositStatus: { in: ["paid", "awaiting"] },
        depositAmount: { gt: 0 },
      },
      select: { id: true, title: true, depositStatus: true, depositAmount: true, clientArchivedAt: true },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    }),
    getDepositInstructions(),
  ]);
  return (
    <div className="studio-page">
      <header>
        <p className="studio-eyebrow">TWOJE KONTO</p>
        <h1 className="studio-page-title">Płatności</h1>
        <p className="studio-page-description">
          Zadatki do wpłaty i zapisane rozliczenia sesji. Nie pobieramy płatności automatycznie.
        </p>
      </header>
      <section className="studio-panel space-y-3">
        <h2 className="text-lg font-semibold">Do wpłaty · {visits.length}</h2>
        {visits.map((visit) => (
          <article key={visit.id} className="space-y-2">
            <Link
              className="text-sm text-ink-gold"
              href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`}
            >
              {visit.project.title} · {formatCoolinkDateTime(visit.startsAt)}
            </Link>
            <BlikDeposit
              visit={{ ...visit, projectKind: visit.project.kind, projectStatus: visit.project.status }}
              instructions={instructions}
            />
          </article>
        ))}
        {!visits.length && <p className="text-sm text-ink-grey">Brak zadatków oczekujących na wpłatę.</p>}
      </section>
      <section className="studio-panel space-y-3" aria-labelledby="paid-deposits-title">
        <h2 id="paid-deposits-title" className="text-lg font-semibold">
          Potwierdzone zadatki
        </h2>
        <p className="text-xs text-ink-grey">
          Wpłaty potwierdzone przez studio, przypisane do sesji. Zadatek może być już uwzględniony w
          rozliczeniu wizyty — nie sumuj tych kwot.
        </p>
        {paidDeposits.map((visit) => (
          <article key={visit.id} className="flow-board-card">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-semibold">{visit.project.title}</p>
                <p className="text-xs text-ink-grey">Termin sesji: {formatCoolinkDateTime(visit.startsAt)}</p>
              </div>
              <p className="font-semibold text-ink-gold">{money((visit.depositAmount ?? 0) * 100)}</p>
            </div>
            <Link
              className="studio-secondary-link mt-3"
              href={`/app/portal/projects?project=${visit.project.id}&appointment=${visit.id}${visit.project.clientArchivedAt ? "&archive=1" : ""}`}
            >
              Szczegóły sesji
            </Link>
          </article>
        ))}
        {!paidDeposits.length && (
          <p className="text-sm text-ink-grey">Brak potwierdzonych zadatków przypisanych do sesji.</p>
        )}
      </section>
      {legacyDeposits.length > 0 && (
        <section className="studio-panel space-y-3" aria-labelledby="legacy-deposits-title">
          <h2 id="legacy-deposits-title" className="text-lg font-semibold">
            Zadatki bez przypisanej sesji
          </h2>
          <p className="text-xs text-ink-grey">
            Starsze zapisy projektu wymagają przypisania przez studio. Nie doliczamy ich do rozliczeń ani nie
            prosimy o ponowną wpłatę.
          </p>
          {legacyDeposits.map((project) => (
            <article key={project.id} className="flow-board-card">
              <p className="font-semibold">{project.title}</p>
              <p className="mt-1 text-sm text-ink-grey">
                {project.depositStatus === "paid"
                  ? "Potwierdzony zapis projektu"
                  : "Do wyjaśnienia ze studiem"}{" "}
                · {money((project.depositAmount ?? 0) * 100)}
              </p>
              <Link
                className="studio-secondary-link mt-3"
                href={`/app/portal/projects?project=${project.id}${project.clientArchivedAt ? "&archive=1" : ""}`}
              >
                Szczegóły projektu
              </Link>
            </article>
          ))}
          <Link href="/app/portal/messages" className="studio-secondary-link">
            Skontaktuj się ze studiem
          </Link>
        </section>
      )}
      <section className="studio-panel space-y-3">
        <h2 className="text-lg font-semibold">Historia rozliczeń</h2>
        {entries.map((entry) => (
          <article className="flow-board-card" key={entry.id}>
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-semibold">{entry.appointment?.project.title ?? "Wizyta"}</p>
                <p className="text-xs text-ink-grey">{formatCoolinkDateTime(entry.createdAt)}</p>
              </div>
              <p className="font-semibold text-ink-gold">{money(entry.paidCents)}</p>
            </div>
            <p className="mt-2 text-xs text-ink-grey">
              Rabat: {money(entry.discountCents)} · Voucher: {money(entry.voucherCents)}
            </p>
            {entry.appointment && (
              <Link
                className="studio-secondary-link mt-3"
                href={`/app/portal/projects?project=${entry.appointment.project.id}&appointment=${entry.appointment.id}${entry.appointment.project.clientArchivedAt ? "&archive=1" : ""}`}
              >
                Szczegóły sesji
              </Link>
            )}
          </article>
        ))}
        {!entries.length && <p className="text-sm text-ink-grey">Brak zapisanych rozliczeń.</p>}
        {entries.length === 100 && (
          <p className="text-xs text-ink-grey">
            Ostatnie 100 rozliczeń. Starsze sesje są dostępne w historii projektów.
          </p>
        )}
      </section>
    </div>
  );
}
