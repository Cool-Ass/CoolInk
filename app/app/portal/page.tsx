import VisitJourney from "@/components/client/VisitJourney";
import { getDepositInstructions } from "@/lib/depositSettings";
import BlikDeposit from "@/components/client/BlikDeposit";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentClient } from "@/lib/clientAuth";
import { prisma } from "@/lib/prisma";

import { formatCoolinkDateTime } from "@/lib/dateTime";
import { CalendarDays, Images, MessageCircle, ArrowUpRight, CheckCircle2, FilePenLine, Wallet, Clock3, Plus } from "lucide-react";
import LoyaltyCard from "@/components/client/LoyaltyCard";
import ClientAnnouncements from "@/components/client/ClientAnnouncements";
import { getClientAnnouncements } from "@/lib/announcements";
import { getLoyaltyCard } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  const current = await getCurrentClient();
  if (!current) redirect("/app");
  const { booking } = await searchParams;
  const now = new Date();
  const [client, projects, activeVisits, documents, depositVisits, depositInstructions, latestCompleted] = await Promise.all([
    prisma.client.findUniqueOrThrow({ where: { id: current.id }, select: { firstName: true } }),
    prisma.tattooProject.findMany({
      where: { clientId: current.id, clientArchivedAt: null, status: { not: "cancelled" } },
      select: { id: true, title: true, kind: true, status: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    prisma.appointment.findMany({ where: { project: { clientId: current.id, clientArchivedAt: null, status: { notIn: ["cancelled", "completed"] } }, endsAt: { gte: now }, status: { in: ["requested", "proposed", "confirmed"] }, NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: now } } } } }, include: { project: { select: { id: true, title: true, status: true, kind: true } } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] }),
    prisma.studioDocument.findMany({ where: { published: true, category: "consent" }, select: { version: true, acceptances: { where: { clientId: current.id }, select: { version: true, sessionSignatures: { select: { appointmentId: true } } } } } }),
    prisma.appointment.findMany({ where: { project: { clientId: current.id, clientArchivedAt: null, kind: "tattoo", status: { notIn: ["completed", "cancelled"] } }, status: { in: ["requested", "proposed", "confirmed"] }, depositStatus: "awaiting", depositAmount: { gt: 0 } }, include: { project: { select: { id: true, title: true, kind: true, status: true } } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] }),
    getDepositInstructions(),
    prisma.appointment.findFirst({ where: { project: { clientId: current.id, kind: "tattoo" }, status: "completed", OR: [{ serviceType: null }, { serviceType: "tattoo" }] }, orderBy: { endsAt: "desc" }, include: { project: { select: { id: true, title: true } }, loyaltyEntry: { select: { voidedAt: true } } } }),
  ]);
  // Exclude expired waitlist offers using the same active-visit predicate as the journey.
  const activeIds = new Set(activeVisits.map(visit => visit.id));
  const pendingDeposits = depositVisits.filter(visit => activeIds.has(visit.id));
  const nextVisit = activeVisits.find(visit => visit.status === "confirmed") ?? activeVisits[0];
  const primary = projects.find(project => project.id === nextVisit?.project.id) ?? projects.find(project => project.status === "awaiting_client") ?? projects.find(project => !["completed", "cancelled"].includes(project.status));
  const missingFor = (visit: (typeof activeVisits)[number]) =>
    visit.status === "confirmed" && visit.project.kind === "tattoo" && (!visit.serviceType || visit.serviceType === "tattoo")
      ? documents.filter(doc => !doc.acceptances.some(a => a.version === doc.version && a.sessionSignatures.some(signature => signature.appointmentId === visit.id))).length
      : 0;
  const missingConsents = nextVisit ? missingFor(nextVisit) : 0;
  const focusProject = nextVisit?.project ?? primary;
  const tasks = [
    ...activeVisits.filter(visit => visit.status === "proposed").map(visit => ({
      key: `proposal-${visit.id}`, icon: CalendarDays, title: "Odpowiedz na propozycję terminu", detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`, href: `/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`, cta: "Sprawdź termin",
    })),
    ...projects.filter(project => project.status === "awaiting_client").map(project => ({
      key: `project-${project.id}`, icon: MessageCircle, title: "Uzupełnij informacje dla studia", detail: project.title, href: `/app/portal/messages?project=${project.id}`, cta: "Otwórz rozmowę",
    })),
    ...activeVisits.filter(visit => visit.status === "confirmed" && visit.confirmationRequestedAt && !visit.clientConfirmedAt).map(visit => ({
      key: `attendance-${visit.id}`, icon: CalendarDays, title: "Potwierdź obecność na wizycie", detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`, href: `/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`, cta: "Potwierdź obecność",
    })),
    ...pendingDeposits.map(visit => ({
      key: `deposit-${visit.id}`, icon: Wallet, title: "Sprawdź zadatek do wpłaty", detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)}`, href: `#deposit-${visit.id}`, cta: "Dane do wpłaty",
    })),
    ...activeVisits.filter(visit => missingFor(visit) > 0).map(visit => ({
      key: `documents-${visit.id}`, icon: FilePenLine, title: "Podpisz dokumenty przed sesją", detail: `${visit.project.title} · ${formatCoolinkDateTime(visit.startsAt)} · pozostało: ${missingFor(visit)}`, href: `/app/portal/documents?appointment=${visit.id}`, cta: "Uzupełnij",
    })),
  ];
  const waiting = activeVisits.filter(visit => visit.status === "requested");
  const loyalty = await getLoyaltyCard(current.id);
  const announcements = await getClientAnnouncements(current.id);

  return <div className="studio-page">
    <header className="flex flex-wrap items-end justify-between gap-3"><div>
      <p className="studio-eyebrow">COOLINK FLOW · TWÓJ TATUAŻ</p>
      <h1 className="studio-page-title">Cześć, {client.firstName}.</h1>
      <p className="studio-page-description">Twój tatuaż od pierwszego pomysłu do ostatniej sesji.</p>
    </div><Link href="/app/portal/calendar" className="studio-primary-link"><Plus aria-hidden size={16}/> Nowy tatuaż</Link></header>
    <section className="studio-panel space-y-4" aria-labelledby="client-tasks-title">
      <div className="flex items-center justify-between gap-3">
        <div><p className="studio-eyebrow">TWÓJ NASTĘPNY KROK</p><h2 id="client-tasks-title" className="mt-1 text-xl font-semibold">Do zrobienia</h2></div>
        <span className="rounded-full border border-ink-gold/30 bg-ink-gold/10 px-3 py-1 text-xs font-semibold text-ink-gold">{tasks.length}</span>
      </div>
      {tasks.length ? <ul className="space-y-2">{tasks.map(({ key, icon: Icon, title, detail, href, cta }, index) => <li key={key}><Link href={href} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 hover:border-ink-gold/50 ${index === 0 ? "border-ink-gold/50 bg-ink-gold/10" : "border-ink-white/10"}`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-gold/10 text-ink-gold"><Icon aria-hidden className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">{index === 0 && <span className="mb-1 block text-xs font-semibold text-ink-gold">Zacznij tutaj</span>}<span className="block text-sm font-medium">{title}</span><span className="mt-1 block break-words text-xs text-ink-grey">{detail}</span></span>
        <span className="flex min-h-10 items-center gap-1 text-xs font-semibold text-ink-gold">{cta}<ArrowUpRight aria-hidden className="h-4 w-4" /></span>
      </Link></li>)}</ul> : <p className="flex items-center gap-2 text-sm text-ink-grey"><CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-emerald-400" />Na ten moment nie masz nic do zrobienia.</p>}
      {waiting.length > 0 && <div className="border-t border-ink-white/10 pt-3"><h3 className="flex items-center gap-2 text-sm font-semibold text-ink-grey"><Clock3 aria-hidden className="h-4 w-4" />Czekasz na studio · {waiting.length}</h3><ul className="mt-2 space-y-2">{waiting.map(visit => <li key={visit.id}><Link className="block rounded-lg px-2 py-2 text-sm hover:bg-ink-white/5" href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`}>{visit.project.title}<span className="mt-1 block text-xs text-ink-grey">Prośba o termin · {formatCoolinkDateTime(visit.startsAt)}</span></Link></li>)}</ul></div>}
    </section>
    {activeVisits.length > 0 && <section className="studio-panel space-y-3" aria-labelledby="client-upcoming-title">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="client-upcoming-title" className="text-xl font-semibold">Nadchodzące wizyty</h2><Link href="/app/portal/visits" className="text-sm text-ink-gold">Wszystkie wizyty →</Link></div>
      <ul className="space-y-2">{activeVisits.map(visit => <li key={visit.id}><Link href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`} className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-white/10 p-3 hover:border-ink-gold/50">
        <span className="min-w-0"><span className="block break-words text-sm font-medium">{visit.project.title}</span><span className="block text-xs text-ink-grey">{formatCoolinkDateTime(visit.startsAt)}</span></span>
        <span className="text-xs text-ink-gold">{visit.status === "confirmed" ? "Potwierdzona" : visit.status === "proposed" ? "Propozycja" : "Oczekuje na studio"}</span>
      </Link></li>)}</ul>
    </section>}
    {(nextVisit || latestCompleted) && <VisitJourney visit={(nextVisit ?? latestCompleted)!} missingSignatures={missingConsents} settled={Boolean(!nextVisit && latestCompleted?.loyaltyEntry && !latestCompleted.loyaltyEntry.voidedAt)} />}
    {pendingDeposits.map(visit => <div id={`deposit-${visit.id}`} key={visit.id} className="scroll-mt-24 space-y-2"><Link href={`/app/portal/projects?project=${visit.projectId}&appointment=${visit.id}`} className="text-sm text-ink-gold">Zadatek · {visit.project.title} · {formatCoolinkDateTime(visit.startsAt)} →</Link><BlikDeposit visit={{ ...visit, projectKind: visit.project.kind, projectStatus: visit.project.status }} instructions={depositInstructions} /></div>)}
    {announcements.length > 0 && <ClientAnnouncements initial={announcements} />}

    {!focusProject && <section className="studio-hero"><p className="studio-eyebrow">TWÓJ POMYSŁ. TWOJA HISTORIA.</p><h2 className="mt-3 text-2xl font-semibold">Zacznij od wolnego terminu.</h2><p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-grey">Wybierz termin w kalendarzu, opisz swój pomysł i dodaj inspiracje. Szczegóły ustalimy razem.</p><Link href={`/app/portal/calendar${booking ? `?booking=${encodeURIComponent(booking)}` : ""}`} className="studio-primary-link mt-5">Sprawdź terminy <ArrowUpRight aria-hidden className="h-4 w-4" /></Link></section>}
    <LoyaltyCard card={loyalty} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Link href="/app/portal/projects" className="studio-shortcut"><Images aria-hidden /><div><p className="text-sm font-medium">Twoje tatuaże · {projects.length}</p><p className="mt-1 text-xs text-ink-grey">Inspiracje, historia i szczegóły.</p></div></Link>
      <Link href={`/app/portal/calendar${booking ? `?booking=${encodeURIComponent(booking)}` : ""}`} className="studio-shortcut"><CalendarDays aria-hidden /><div><p className="text-sm font-medium">Wolne terminy</p><p className="mt-1 text-xs text-ink-grey">Umów wizytę lub konsultację.</p></div></Link>
      <Link href="/app/portal/visits" className="studio-shortcut"><CalendarDays aria-hidden /><div><p className="text-sm font-medium">Moje wizyty</p><p className="mt-1 text-xs text-ink-grey">Terminy i historia sesji.</p></div></Link>
      <Link href="/app/portal/payments" className="studio-shortcut"><Wallet aria-hidden /><div><p className="text-sm font-medium">Płatności</p><p className="mt-1 text-xs text-ink-grey">Zadatki i rozliczenia.</p></div></Link>
      <Link href="/app/portal/documents" className="studio-shortcut"><FilePenLine aria-hidden /><div><p className="text-sm font-medium">Dokumenty</p><p className="mt-1 text-xs text-ink-grey">Zgody i podpisy.</p></div></Link>
      <Link href="/app/portal/messages" className="studio-shortcut"><MessageCircle aria-hidden /><div><p className="text-sm font-medium">Kontakt ze studiem</p><p className="mt-1 text-xs text-ink-grey">Ustalmy szczegóły Twojego pomysłu.</p></div></Link>
    </div>
  </div>;
}
