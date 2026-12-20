import { awaitingVisitDeposit } from "@/lib/flowVisits";
import VisitJourney from "@/components/client/VisitJourney";
import { getDepositInstructions } from "@/lib/depositSettings";
import BlikDeposit from "@/components/client/BlikDeposit";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentClient } from "@/lib/clientAuth";
import { prisma } from "@/lib/prisma";

import { formatCoolinkDateTime } from "@/lib/dateTime";
import {
  CalendarDays,
  MessageCircle,
  ArrowRight,
  Heart,
  CheckCircle2,
  FilePenLine,
  Wallet,
  Clock3,
  Plus,
} from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import SessionProgress from "@/components/ui/SessionProgress";
import { clientProjectStage } from "@/lib/projectWorkflow";
import LoyaltyCard, { LoyaltyProgress } from "@/components/client/LoyaltyCard";
import ClientAnnouncements from "@/components/client/ClientAnnouncements";
import { getClientAnnouncements } from "@/lib/announcements";
import { getLoyaltyCard } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string }>;
}) {
  const current = await getCurrentClient();
  if (!current) redirect("/app");
  const { booking } = await searchParams;
  const now = new Date();
  const [
    client,
    projects,
    activeVisits,
    documents,
    depositVisits,
    depositInstructions,
    latestCompleted,
    totals,
    loyalty,
    announcements,
  ] = await Promise.all([
    prisma.client.findUniqueOrThrow({ where: { id: current.id }, select: { firstName: true } }),
    prisma.tattooProject.findMany({
      where: { clientId: current.id, clientArchivedAt: null, status: { not: "cancelled" } },
      select: {
        id: true,
        title: true,
        kind: true,
        status: true,
        updatedAt: true,
        estimatedSessionsMin: true,
        estimatedSessionsMax: true,
        _count: {
          select: {
            appointments: {
              where: { status: "completed", OR: [{ serviceType: null }, { serviceType: "tattoo" }] },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    prisma.appointment.findMany({
      where: {
        project: {
          clientId: current.id,
          clientArchivedAt: null,
          status: { notIn: ["cancelled", "completed"] },
        },
        endsAt: { gte: now },
        status: { in: ["requested", "proposed", "confirmed"] },
        NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: now } } } },
      },
      include: { project: { select: { id: true, title: true, status: true, kind: true } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    prisma.studioDocument.findMany({
      where: { published: true, category: "consent" },
      select: {
        version: true,
        acceptances: {
          where: { clientId: current.id },
          select: { version: true, sessionSignatures: { select: { appointmentId: true } } },
        },
      },
    }),
    prisma.appointment.findMany({
      where: awaitingVisitDeposit(current.id, now),
      include: { project: { select: { id: true, title: true, kind: true, status: true } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    getDepositInstructions(),
    prisma.appointment.findFirst({
      where: {
        project: { clientId: current.id, kind: "tattoo" },
        status: "completed",
        OR: [{ serviceType: null }, { serviceType: "tattoo" }],
      },
      orderBy: { endsAt: "desc" },
      include: {
        project: { select: { id: true, title: true } },
        loyaltyEntry: { select: { voidedAt: true } },
      },
    }),
    prisma.loyaltyEntry.aggregate({
      where: { clientId: current.id, kind: "visit", voidedAt: null },
      _sum: { paidCents: true },
    }),
    getLoyaltyCard(current.id),
    getClientAnnouncements(current.id),
  ]);
  // Exclude expired waitlist offers using the same active-visit predicate as the journey.
  const activeIds = new Set(activeVisits.map((visit) => visit.id));
  const pendingDeposits = depositVisits.filter((visit) => activeIds.has(visit.id));
  const nextVisit = activeVisits.find((visit) => visit.status === "confirmed") ?? activeVisits[0];
  const primary =
    projects.find((project) => project.id === nextVisit?.project.id) ??
    projects.find((project) => project.status === "awaiting_client") ??
    projects.find((project) => !["completed", "cancelled"].includes(project.status));
  const missingFor = (visit: (typeof activeVisits)[number]) =>
    visit.status === "confirmed" &&
    visit.project.kind === "tattoo" &&
    (!visit.serviceType || visit.serviceType === "tattoo")
      ? documents.filter(
          (doc) =>
            !doc.acceptances.some(
              (a) =>
                a.version === doc.version &&
                a.sessionSignatures.some((signature) => signature.appointmentId === visit.id),
            ),
        ).length
      : 0;
  const missingConsents = nextVisit ? missingFor(nextVisit) : 0;

  const tasks = [
    ...activeVisits
      .filter((visit) => visit.status === "proposed")
      .map((visit) => ({
        key: `proposal-${visit.id}`,
        icon: CalendarDays,
        title: "Odpowiedz na propozycję terminu",
        detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`,
        href: `/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`,
        cta: "Sprawdź termin",
      })),
    ...projects
      .filter((project) => project.status === "awaiting_client")
      .map((project) => ({
        key: `project-${project.id}`,
        icon: MessageCircle,
        title: "Uzupełnij informacje dla studia",
        detail: project.title,
        href: `/app/portal/messages?project=${project.id}`,
        cta: "Otwórz rozmowę",
      })),
    ...activeVisits
      .filter(
        (visit) => visit.status === "confirmed" && visit.confirmationRequestedAt && !visit.clientConfirmedAt,
      )
      .map((visit) => ({
        key: `attendance-${visit.id}`,
        icon: CalendarDays,
        title: "Potwierdź obecność na wizycie",
        detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`,
        href: `/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`,
        cta: "Potwierdź obecność",
      })),
    ...pendingDeposits.map((visit) => ({
      key: `deposit-${visit.id}`,
      icon: Wallet,
      title: "Sprawdź zadatek do wpłaty",
      detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`,
      href: `#deposit-${visit.id}`,
      cta: "Dane do wpłaty",
    })),
    ...activeVisits
      .filter((visit) => missingFor(visit) > 0)
      .map((visit) => ({
        key: `documents-${visit.id}`,
        icon: FilePenLine,
        title: "Podpisz dokumenty przed sesją",
        detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)} · pozostało: ${missingFor(visit)}`,
        href: `/app/portal/documents?appointment=${visit.id}`,
        cta: "Uzupełnij",
      })),
  ];
  const waiting = activeVisits.filter((visit) => visit.status === "requested");
  const book = "/app/portal/calendar" + (booking ? "?booking=" + encodeURIComponent(booking) : "");
  const priority = tasks[0];
  const projectUrl = (id: string) => "/app/portal/projects?project=" + encodeURIComponent(id);
  const hero = priority
    ? {
        eyebrow: "Wymaga Twojej decyzji",
        title: priority.title,
        detail: priority.detail,
        href: priority.href,
        cta: priority.cta,
      }
    : nextVisit
      ? {
          eyebrow: nextVisit.status === "confirmed" ? "Twoja następna wizyta" : "Czekasz na studio",
          title: nextVisit.project.title,
          detail:
            formatCoolinkDateTime(nextVisit.startsAt) +
            (nextVisit.status === "requested"
              ? " · Prośba czeka na potwierdzenie studia."
              : " · Wizyta potwierdzona"),
          href: projectUrl(nextVisit.projectId) + "&appointment=" + encodeURIComponent(nextVisit.id),
          cta: "Szczegóły wizyty",
        }
      : primary
        ? {
            eyebrow: "Twój projekt",
            title: primary.title,
            detail: clientProjectStage(primary.status),
            href: projectUrl(primary.id),
            cta: "Otwórz projekt",
          }
        : {
            eyebrow: "Czas na nowy pomysł",
            title: "Zacznij od wolnego terminu.",
            detail:
              "Wybierz termin w kalendarzu, opisz swój pomysł i dodaj inspiracje. Szczegóły ustalimy razem.",
            href: book,
            cta: "Sprawdź terminy",
          };
  return (
    <div className="studio-page">
      <header className="flow-pagehead">
        <div>
          <p className="studio-eyebrow">CoolInk Flow · Twój tatuaż</p>
          <h1 className="studio-page-title">Hej, {client.firstName}!</h1>
          <p className="studio-page-description">Wszystko związane z Twoim tatuażem w jednym miejscu.</p>
        </div>
        <Link href={book} className="studio-primary-link">
          <Plus size={17} aria-hidden />
          Zaplanuj nowy tatuaż
        </Link>
      </header>
      <section className="flow-hero" aria-label="Twój następny krok">
        <span aria-hidden className="flow-mark">
          CI
        </span>
        <p className="studio-eyebrow">{hero.eyebrow}</p>
        <h2>{hero.title}</h2>
        <p>{hero.detail}</p>
        <Link href={hero.href} className="studio-primary-link">
          {hero.cta}
          <ArrowRight size={17} aria-hidden />
        </Link>
      </section>
      <div className="flow-pair">
        <section className="studio-panel">
          <header className="flow-between">
            <h2>Mój projekt</h2>
            <Link className="flow-link" href="/app/portal/projects">
              Wszystkie projekty →
            </Link>
          </header>
          {primary ? (
            <>
              <div className="flow-between">
                <h3 className="text-base font-semibold">{primary.title}</h3>
                <StatusBadge status={primary.status}>{clientProjectStage(primary.status)}</StatusBadge>
              </div>
              {primary.kind === "tattoo" && (
                <SessionProgress project={primary} completed={primary._count.appointments} />
              )}
              <Link className="flow-link" href={projectUrl(primary.id)}>
                Otwórz projekt →
              </Link>
            </>
          ) : (
            <p className="flow-empty">Nie masz jeszcze aktywnego projektu.</p>
          )}
        </section>
        <section className="studio-panel" aria-labelledby="client-tasks-title">
          <header className="flow-between">
            <h2 id="client-tasks-title">Do zrobienia</h2>
            <span className="flow-count">{tasks.length}</span>
          </header>
          {tasks.map(({ key, icon: Icon, title, detail, href }) => (
            <Link className="flow-row" key={key} href={href}>
              <span className="flow-tile">
                <Icon size={18} aria-hidden />
              </span>
              <span className="flow-copy">
                <b>{title}</b>
                <small>{detail}</small>
              </span>
              <ArrowRight size={16} aria-hidden />
            </Link>
          ))}
          {!tasks.length && (
            <p className="flex items-center gap-2 text-sm text-ink-grey">
              <CheckCircle2 size={17} className="text-emerald-300" aria-hidden />
              Na ten moment nie masz nic do zrobienia.
            </p>
          )}
          {waiting.map((visit) => (
            <Link
              key={visit.id}
              href={projectUrl(visit.projectId) + "&appointment=" + encodeURIComponent(visit.id)}
              className="flow-row"
            >
              <Clock3 size={18} aria-hidden />
              <span className="flow-copy">
                <b>Czekasz na studio · {visit.project.title}</b>
                <small>Prośba o termin · {formatCoolinkDateTime(visit.startsAt)}</small>
              </span>
            </Link>
          ))}
          <Link href="/app/portal/aftercare" className="flow-row">
            <span className="flow-tile">
              <Heart size={18} aria-hidden />
            </span>
            <span className="flow-copy">
              <b>Pielęgnacja</b>
              <small>Instrukcje i kontakt po sesji</small>
            </span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        </section>
      </div>
      <div className="flow-trio">
        <section className="studio-panel">
          <h2>Wiadomości</h2>
          <p>Masz pytanie? Napisz bezpośrednio do studia.</p>
          <Link className="studio-secondary-link" href="/app/portal/messages">
            <MessageCircle size={16} />
            Otwórz rozmowy
          </Link>
        </section>
        <section className="studio-panel">
          <h2>Twoje korzyści</h2>
          <LoyaltyProgress card={loyalty} compact />
          <Link className="flow-link" href="/app/portal/benefits">
            Program lojalnościowy →
          </Link>
        </section>
        <section className="studio-panel">
          <h2>Płatności</h2>
          <div>
            <strong className="text-2xl">
              {((totals._sum.paidCents ?? 0) / 100).toLocaleString("pl-PL")} zł
            </strong>
            <p>Wpłaty za rozliczone wizyty</p>
          </div>
          <Link className="flow-link" href="/app/portal/payments">
            Zadatki i historia →
          </Link>
        </section>
      </div>
      {activeVisits.length > 0 && (
        <section className="studio-panel space-y-3" aria-labelledby="client-upcoming-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="client-upcoming-title" className="text-xl font-semibold">
              Nadchodzące wizyty
            </h2>
            <Link href="/app/portal/visits" className="text-sm text-ink-gold">
              Wszystkie wizyty →
            </Link>
          </div>
          <ul className="space-y-2">
            {activeVisits.map((visit) => (
              <li key={visit.id}>
                <Link
                  href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`}
                  className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-white/10 p-3 hover:border-ink-gold/50"
                >
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-medium">{visit.project.title}</span>
                    <span className="block text-xs text-ink-grey">
                      {formatCoolinkDateTime(visit.startsAt)}
                    </span>
                  </span>
                  <span className="text-xs text-ink-gold">
                    {visit.status === "confirmed"
                      ? "Potwierdzona"
                      : visit.status === "proposed"
                        ? "Propozycja"
                        : "Oczekuje na studio"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(nextVisit || latestCompleted) && (
        <VisitJourney
          visit={(nextVisit ?? latestCompleted)!}
          missingSignatures={missingConsents}
          settled={Boolean(
            !nextVisit && latestCompleted?.loyaltyEntry && !latestCompleted.loyaltyEntry.voidedAt,
          )}
        />
      )}
      {pendingDeposits.map((visit) => (
        <div id={`deposit-${visit.id}`} key={visit.id} className="scroll-mt-24 space-y-2">
          <Link
            href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`}
            className="text-sm text-ink-gold"
          >
            Zadatek · {visit.project.title} · {formatCoolinkDateTime(visit.startsAt)} →
          </Link>
          <BlikDeposit
            visit={{ ...visit, projectKind: visit.project.kind, projectStatus: visit.project.status }}
            instructions={depositInstructions}
          />
        </div>
      ))}
      {announcements.length > 0 && <ClientAnnouncements initial={announcements} />}

      <div className="flow-between">
        <LoyaltyCard card={loyalty} compact />
        <Link className="flow-link" href="/app/portal/documents">
          Zgody i dokumenty →
        </Link>
      </div>
    </div>
  );
}
