import { visibleVisit } from "@/lib/flowVisits";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { messageRecipient, visibleMessages } from "@/lib/messageVisibility";
import { coolinkDayRange, formatCoolinkDateTime, formatCoolinkTime } from "@/lib/dateTime";
import { pendingLoyaltyCorrections } from "@/lib/loyaltyCorrections";
import { getAdminSectionLayout } from "@/lib/adminSectionSettings";
import {
  projectActions,
  sortStudioActions,
  splitStudioActions,
  visitContext,
  type StudioAction,
} from "@/lib/studioActions";
import AdminSections from "@/components/admin/AdminSections";
import StudioActionQueue from "@/components/admin/StudioActionQueue";
import FreeStudioSlots from "@/components/admin/FreeStudioSlots";
import StatusBadge from "@/components/ui/StatusBadge";
import { FlowAvatar } from "@/components/ui/FlowNavigation";
import { flowProjectHref } from "@/lib/flowProjectStages";
import {
  CalendarDays,
  CalendarPlus,
  Folder,
  Inbox,
  MessageCircle,
  Plus,
  UserPlus,
  Wallet,
  Clock3,
} from "lucide-react";

export const dynamic = "force-dynamic";
const fmt = (value: Date) =>
  formatCoolinkDateTime(value, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ access?: string }>;
}) {
  const { access } = await searchParams;
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const now = new Date();
  const { start, end } = coolinkDayRange(now);
  const soon = new Date(+now + 14 * 86400_000);
  const visible = visibleMessages(messageRecipient("admin", admin.id));
  const visitFields = {
    id: true,
    startsAt: true,
    createdAt: true,
    status: true,
    loyaltyEntry: { select: { id: true } },
  } as const;
  const finance = hasAdminPermission(admin.role, "finance.manage");
  const [
    today,
    projects,
    upcoming,
    messages,
    direct,
    unpaid,
    corrections,
    waitlist,
    layout,
    counts,
    contacts,
    recent,
    payments,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        ...visibleVisit(now),
        startsAt: { gte: start, lt: end },
        status: { notIn: ["cancelled", "no_show"] },
      },
      include: { project: { include: { client: true } } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.tattooProject.findMany({
      where: {
        clientArchivedAt: null,
        status: { notIn: ["completed", "cancelled"] },
        OR: [
          { nextAction: { not: null } },
          {
            status: {
              in: [
                "inquiry",
                "reviewing",
                "awaiting_client",
                "awaiting_confirmation",
                "awaiting_deposit",
                "date_proposed",
                "awaiting_next_session",
              ],
            },
          },
          { appointments: { some: { status: "requested" } } },
        ],
      },
      include: { client: true, appointments: { where: visibleVisit(now), select: visitFields } },
      orderBy: [{ nextActionDueAt: "asc" }, { createdAt: "asc" }],
      take: 100,
    }),
    prisma.appointment.findMany({
      where: {
        ...visibleVisit(now),
        startsAt: { gte: end, lte: soon },
        status: { in: ["confirmed", "proposed", "requested"] },
      },
      include: { project: { include: { client: true } } },
      orderBy: { startsAt: "asc" },
      take: 8,
    }),
    prisma.projectMessage.findMany({
      where: { ...visible, author: "client", readAt: null },
      include: {
        project: {
          include: { client: true, appointments: { where: visibleVisit(now), select: visitFields } },
        },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    prisma.directMessage.findMany({
      where: { ...visible, author: "client", readAt: null },
      include: { client: true },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    hasAdminPermission(admin.role, "finance.manage")
      ? prisma.appointment.findMany({
          where: {
            status: "completed",
            loyaltyEntry: null,
            project: { kind: "tattoo" },
            OR: [{ serviceType: null }, { serviceType: "tattoo" }],
          },
          include: { project: { include: { client: true } } },
          orderBy: { startsAt: "asc" },
          take: 100,
        })
      : [],
    hasAdminPermission(admin.role, "finance.manage") ? pendingLoyaltyCorrections() : [],
    prisma.waitlistEntry.findMany({
      where: { status: { in: ["active", "offered"] } },
      include: { client: true, project: { select: { title: true } } },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
    getAdminSectionLayout(admin.id, "dashboard"),
    prisma.tattooProject.groupBy({
      by: ["status"],
      where: { clientArchivedAt: null, status: { notIn: ["completed", "cancelled"] } },
      _count: true,
    }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.tattooProject.findMany({
      where: {
        clientArchivedAt: null,
        status: {
          in: [
            "inquiry",
            "reviewing",
            "awaiting_client",
            "date_proposed",
            "awaiting_confirmation",
            "awaiting_deposit",
            "accepted",
          ],
        },
      },
      select: {
        id: true,
        clientId: true,
        title: true,
        status: true,
        client: { select: { firstName: true, lastName: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 3,
    }),
    finance
      ? prisma.loyaltyEntry.aggregate({
          where: { kind: "visit", voidedAt: null, createdAt: { gte: new Date(+now - 30 * 86400_000) } },
          _sum: { paidCents: true },
        })
      : null,
  ]);
  const actions: StudioAction[] = projects.flatMap((p) => projectActions(p, now));
  const seen = new Set<string>();
  for (const message of messages) {
    if (seen.has(message.projectId)) continue;
    seen.add(message.projectId);
    actions.push({
      key: `message-${message.projectId}`,
      group: "messages",
      priority: +message.createdAt < +now - 12 * 3600_000 ? 1 : 2,
      title: `${message.project.client.firstName} ${message.project.client.lastName} · ${message.project.title}`,
      detail: message.body || "Klient wysłał załącznik.",
      href: `/admin/clients/${message.project.clientId}?view=messages&chat=${encodeURIComponent(message.projectId)}`,
      cta: "Odpowiedz",
      receivedAt: message.createdAt,
      visitAt: visitContext(message.project.appointments, now),
    });
  }
  seen.clear();
  for (const message of direct) {
    if (seen.has(message.clientId)) continue;
    seen.add(message.clientId);
    actions.push({
      key: `direct-${message.clientId}`,
      group: "messages",
      priority: +message.createdAt < +now - 12 * 3600_000 ? 1 : 2,
      title: `${message.client.firstName} ${message.client.lastName}`,
      detail: message.body || "Klient wysłał załącznik.",
      href: `/admin/clients/${message.clientId}?view=messages`,
      cta: "Odpowiedz",
      receivedAt: message.createdAt,
    });
  }
  for (const visit of unpaid)
    actions.push({
      key: `settle-${visit.id}`,
      group: "settlements",
      priority: 2,
      title: `${visit.project.client.firstName} ${visit.project.client.lastName} · ${visit.project.title}`,
      detail: "Zakończona wizyta czeka na rozliczenie.",
      cta: "Rozlicz wizytę",
      href: `/admin/clients/${visit.project.clientId}?view=appointments&settle=${encodeURIComponent(visit.id)}`,
      visitAt: visit.startsAt,
      visitLabel: "Zakończona wizyta",
    });
  for (const correction of corrections)
    actions.push({
      key: `correction-${correction.id}`,
      group: "settlements",
      priority: 1,
      title: `${correction.firstName} ${correction.lastName}`,
      detail: correction.note,
      cta: "Wyjaśnij korektę",
      href: `/admin/clients/${correction.clientId}`,
      dueAt: correction.voidedAt,
    });
  for (const entry of waitlist)
    actions.push({
      key: `waitlist-${entry.id}`,
      group: "waiting",
      priority: entry.offerExpiresAt && entry.offerExpiresAt < now ? 1 : 3,
      title: `${entry.client.firstName} ${entry.client.lastName} · ${entry.project.title}`,
      detail: entry.status === "offered" ? "Oferta terminu na liście rezerwowej" : "Oczekuje na wolny termin",
      cta: "Otwórz listę",
      href: "/admin/waitlist",
      dueAt: entry.offerExpiresAt,
      receivedAt: entry.createdAt,
    });
  const ordered = sortStudioActions(actions);
  const { active, waiting } = splitStudioActions(ordered);
  const newRequests = (counts.find((row) => row.status === "inquiry")?._count ?? 0) + contacts;
  const fullName = (client: { firstName: string; lastName: string }) =>
    [client.firstName, client.lastName].join(" ");
  const visits = (items: typeof today, empty: string) => (
    <section>
      {items.map((visit) => (
        <Link
          key={visit.id}
          href={`/admin/calendar?appointment=${encodeURIComponent(visit.id)}`}
          className="flow-row"
        >
          <time dateTime={visit.startsAt.toISOString()} className="flow-time">
            {items === today ? (
              <>
                <b>{formatCoolinkTime(visit.startsAt)}</b>
                {formatCoolinkTime(visit.endsAt)}
              </>
            ) : (
              fmt(visit.startsAt)
            )}
          </time>
          <span className="flow-line" data-status={visit.status} />
          <span className="flow-copy">
            <b>{fullName(visit.project.client)}</b>
            <small>{visit.project.title}</small>
          </span>
          <StatusBadge status={visit.status}>
            {
              {
                requested: "Do decyzji",
                proposed: "Propozycja",
                confirmed: "Potwierdzona",
                completed: "Zakończona",
              }[visit.status]
            }
          </StatusBadge>
        </Link>
      ))}
      {!items.length && <p className="flow-empty">{empty}</p>}
    </section>
  );
  const metrics = [
    {
      label: "Wizyty dzisiaj",
      value: today.length,
      hint: "Plan dzisiejszego dnia",
      href: "/admin/calendar?view=day",
      icon: CalendarDays,
    },
    {
      label: "Nowe zgłoszenia",
      value: newRequests,
      hint: "Do rozpatrzenia",
      href: "/admin/requests?filter=new",
      icon: Inbox,
    },
    payments
      ? {
          label: "Rozliczone wpłaty",
          value: ((payments._sum.paidCents ?? 0) / 100).toLocaleString("pl-PL") + " zł",
          hint: "Ostatnie 30 dni",
          href: "/admin/finance",
          icon: Wallet,
        }
      : {
          label: "Do zrobienia",
          value: active.length,
          hint: `Oczekujące · ${waiting.length}`,
          href:
            layout.hidden.includes("actions") || layout.collapsed.includes("actions")
              ? undefined
              : "#dashboard-actions",
          icon: Clock3,
        },
    {
      label: "Aktywne projekty",
      value: counts.reduce((sum, row) => sum + row._count, 0),
      hint: "W realizacji i w ustaleniach",
      href: "/admin/projects",
      icon: Folder,
    },
  ];
  const shortcuts = [
    { label: "Wolne terminy", href: "/admin/services", icon: CalendarPlus },
    { label: "Nowy klient", href: "/admin/clients?action=new", icon: UserPlus },
    finance
      ? { label: "Rozlicz wizytę", href: "/admin/finance", icon: Wallet }
      : { label: "Lista rezerwowa", href: "/admin/waitlist", icon: Clock3 },
    { label: "Napisz wiadomość", href: "/admin/messages", icon: MessageCircle },
  ];
  const firstName = admin.name?.trim().split(/\s+/)[0];
  return (
    <div className="studio-page flow-today">
      {access === "denied" && (
        <p role="alert" className="text-sm text-amber-200">
          Twoja rola nie ma dostępu do tego obszaru.
        </p>
      )}
      <AdminSections
        dashboard={{
          heading: (
            <div>
              <p className="studio-eyebrow">
                {formatCoolinkDateTime(now, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <h1 className="studio-page-title">Dzień dobry{firstName ? ", " + firstName : ""}.</h1>
              <p className="studio-page-description">Twój plan dnia i sprawy, które wymagają decyzji.</p>
            </div>
          ),
          primary: (
            <Link href="/admin/calendar?action=new" className="studio-primary-link">
              <Plus size={17} aria-hidden />
              Nowa wizyta
            </Link>
          ),
          summary: (
            <div className="flow-metrics" aria-label="Podsumowanie studia">
              {metrics.map(({ label, value, hint, href, icon: Icon }) => {
                const detail = (
                  <>
                    <span>
                      {label}
                      <Icon size={19} aria-hidden />
                    </span>
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </>
                );
                return href ? (
                  <Link key={label} href={href} className="studio-panel flow-metric">
                    {detail}
                  </Link>
                ) : (
                  <div key={label} className="studio-panel flow-metric">
                    {detail}
                  </div>
                );
              })}
            </div>
          ),
        }}
        scope="dashboard"
        initial={layout}
        masonry
        sections={[
          {
            id: "today",
            title: "Plan dnia",
            action: (
              <Link href="/admin/calendar" className="flow-link">
                Kalendarz →
              </Link>
            ),
            content: visits(today, "Brak wizyt na dziś."),
          },
          {
            id: "actions",
            title: "Wymaga Twojej uwagi",
            content: (
              <StudioActionQueue
                items={ordered.map((item) => ({
                  ...item,
                  visitAt: item.visitAt?.toISOString(),
                  dueAt: item.dueAt?.toISOString(),
                  receivedAt: item.receivedAt?.toISOString(),
                }))}
              />
            ),
          },
          {
            id: "upcoming",
            title: "Najbliższe wizyty",
            content: visits(upcoming, "Brak wizyt w najbliższych 14 dniach."),
          },
          {
            id: "quick",
            title: "Szybkie działania",
            content: (
              <section>
                <div className="flow-quick">
                  {shortcuts.map(({ label, href, icon: Icon }) => (
                    <Link className="studio-secondary-link" key={href} href={href}>
                      <Icon size={16} aria-hidden />
                      {label}
                    </Link>
                  ))}
                </div>
              </section>
            ),
          },
          {
            id: "recent",
            title: "Ostatnie zgłoszenia",
            action: (
              <Link href="/admin/requests" className="flow-link">
                Wszystkie →
              </Link>
            ),
            content: (
              <section>
                {contacts > 0 && (
                  <Link className="flow-row" href="/admin/requests?filter=contact">
                    <Inbox size={18} />
                    <span className="flow-copy">
                      <b>Formularze kontaktowe</b>
                      <small>Nieprzeczytane · {contacts}</small>
                    </span>
                  </Link>
                )}
                {recent.map((project) => (
                  <Link
                    className="flow-row"
                    key={project.id}
                    href={flowProjectHref(project.clientId, project.id)}
                  >
                    <FlowAvatar name={fullName(project.client)} />
                    <span className="flow-copy">
                      <b>{fullName(project.client)}</b>
                      <small>{project.title}</small>
                    </span>
                    <StatusBadge status={project.status} />
                  </Link>
                ))}
                {!contacts && !recent.length && <p className="flow-empty">Brak nowych zgłoszeń.</p>}
              </section>
            ),
          },
          { id: "free", title: "Wolne okna", content: <FreeStudioSlots /> },
        ]}
      />
      {admin.role === "owner" && (
        <Link href="/admin/settings?category=security&section=system-health" className="self-end flow-link">
          Stan systemu →
        </Link>
      )}
      {projects.length === 100 && (
        <p className="text-xs text-ink-grey">
          Wyświetlono pierwsze 100 aktywnych spraw. Wszystkie znajdziesz w zakładce Klienci.
        </p>
      )}
    </div>
  );
}
