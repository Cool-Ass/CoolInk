import Link from "next/link";
import { FileText, Wallet, MessageCircle } from "lucide-react";
import AddToCalendar from "@/components/client/AddToCalendar";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentClient } from "@/lib/clientAuth";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import StatusBadge from "@/components/ui/StatusBadge";
export const dynamic = "force-dynamic";
export default async function FlowVisitsPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/app");
  const now = new Date();
  const visits = await prisma.appointment.findMany({
    where: {
      project: { clientId: client.id },
      OR: [
        { project: { clientArchivedAt: null } },
        { status: { in: ["completed", "cancelled", "no_show"] } },
      ],
      NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: now } } } },
    },
    select: {
      id: true,
      projectId: true,
      startsAt: true,
      endsAt: true,
      status: true,
      serviceType: true,
      project: { select: { title: true, kind: true, clientArchivedAt: true } },
    },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
  const upcoming = visits.filter(
    (v) =>
      !v.project.clientArchivedAt &&
      v.endsAt >= now &&
      ["requested", "proposed", "confirmed"].includes(v.status),
  );
  const session = upcoming.find(
    (visit) =>
      visit.status === "confirmed" &&
      visit.project.kind === "tattoo" &&
      (!visit.serviceType || visit.serviceType === "tattoo"),
  );
  const upcomingIds = new Set(upcoming.map((v) => v.id));
  const past = visits.filter((v) => !upcomingIds.has(v.id)).reverse();
  return (
    <div className="studio-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="studio-eyebrow">TWÓJ TATUAŻ</p>
          <h1 className="studio-page-title">Moje wizyty</h1>
          <p className="studio-page-description">
            Wszystkie terminy, konsultacje i historia sesji w jednym miejscu.
          </p>
        </div>
        <Link href="/app/portal/calendar" className="studio-primary-link">
          Wolne terminy
        </Link>
      </header>
      <div className="flow-pair flow-visits">
        {[
          { title: "Nadchodzące", items: upcoming },
          { title: "Historia", items: past },
        ].map((group) => (
          <section key={group.title} className="studio-panel space-y-3">
            <h2 className="text-lg font-semibold">
              {group.title} · {group.items.length}
            </h2>
            {group.items.map((visit) => (
              <article key={visit.id} className="flow-board-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-ink-gold">{formatCoolinkDateTime(visit.startsAt)}</p>
                    <h3 className="mt-1 font-semibold">{visit.project.title}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {visit.project.clientArchivedAt && (
                      <span className="text-xs text-ink-grey">Archiwum projektu</span>
                    )}
                    <StatusBadge status={visit.status} />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    className="studio-primary-link"
                    href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}${visit.project.clientArchivedAt ? "&archive=1" : ""}`}
                  >
                    {visit.status === "proposed" ? "Odpowiedz na termin" : "Szczegóły wizyty"}
                  </Link>
                  {visit.status === "confirmed" &&
                    visit.project.kind === "tattoo" &&
                    (!visit.serviceType || visit.serviceType === "tattoo") && (
                      <Link
                        className="studio-secondary-link"
                        href={`/app/portal/documents?appointment=${visit.id}`}
                      >
                        Dokumenty
                      </Link>
                    )}
                  {!visit.project.clientArchivedAt &&
                    visit.status === "completed" &&
                    visit.project.kind === "tattoo" &&
                    (!visit.serviceType || visit.serviceType === "tattoo") && (
                      <Link
                        className="studio-secondary-link"
                        href={`/app/portal/aftercare?appointment=${visit.id}`}
                      >
                        Pielęgnacja
                      </Link>
                    )}
                </div>
                {upcomingIds.has(visit.id) && visit.status === "confirmed" && (
                  <AddToCalendar
                    id={visit.id}
                    startsAt={visit.startsAt.toISOString()}
                    endsAt={visit.endsAt.toISOString()}
                  />
                )}
              </article>
            ))}
            {!group.items.length && <p className="text-sm text-ink-grey">Brak wizyt w tej sekcji.</p>}
          </section>
        ))}
        <aside className="studio-panel">
          <h2>Ważne przed wizytą</h2>
          <Link
            className="flow-row"
            href={"/app/portal/documents" + (session ? "?appointment=" + encodeURIComponent(session.id) : "")}
          >
            <FileText size={18} />
            <span className="flow-copy">
              <b>Sprawdź zgody</b>
              <small>{session ? session.project.title : "Dokumenty studia"}</small>
            </span>
          </Link>
          <Link className="flow-row" href="/app/portal/payments">
            <Wallet size={18} />
            <span className="flow-copy">
              <b>Zadatki</b>
              <small>Sprawdź, czy czeka Cię wpłata</small>
            </span>
          </Link>
          <Link className="flow-row" href="/app/portal/messages">
            <MessageCircle size={18} />
            <span className="flow-copy">
              <b>Kontakt ze studiem</b>
              <small>Zapytaj o przygotowanie do sesji</small>
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
