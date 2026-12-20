import { visibleVisit } from "@/lib/flowVisits";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/adminPage";
import { FLOW_STAGES, flowStage, flowProjectHref } from "@/lib/flowProjectStages";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import { ADMIN_STATUS_LABEL, isProjectStatus } from "@/lib/projectWorkflow";
import { hasAdminPermission } from "@/lib/adminPermissions";
import ContactInquiries from "@/components/admin/ContactInquiries";
import { requestFilter, matchesRequest, requestFilters } from "@/lib/requestFilters";
import SessionProgress from "@/components/ui/SessionProgress";
import { FlowAvatar } from "@/components/ui/FlowNavigation";
import StatusBadge from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

export default async function FlowProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string; filter?: string }>;
}) {
  const admin = await requireAdminPage("operations.manage");
  const canManageFinance = hasAdminPermission(admin.role, "finance.manage");
  const query = await searchParams;
  const inbox = query.view === "requests";
  const history = query.view === "history";
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const now = new Date();
  const filter = requestFilter(inbox ? query.filter : null);
  const showContacts = inbox && ["all", "new", "contact"].includes(filter);
  const [contacts, projects] = await Promise.all([
    showContacts
      ? prisma.contactMessage.findMany({
          where: {
            isRead: false,
            ...(q
              ? {
                  OR: ["name", "email", "subject", "message"].map((field) => ({
                    [field]: { contains: q, mode: "insensitive" },
                  })),
                }
              : {}),
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, email: true, subject: true, message: true, createdAt: true },
        })
      : [],
    prisma.tattooProject.findMany({
      where: {
        ...(history
          ? { OR: [{ status: { in: ["completed", "cancelled"] } }, { clientArchivedAt: { not: null } }] }
          : { clientArchivedAt: null, status: { notIn: ["completed", "cancelled"] } }),
        ...(inbox
          ? {
              OR: [
                {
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
                {
                  appointments: {
                    some: {
                      ...visibleVisit(now),
                      OR: [
                        { status: { in: ["requested", "proposed"] } },
                        { status: "confirmed", depositStatus: "awaiting" },
                      ],
                    },
                  },
                },
                {
                  depositAssignedAppointmentId: null,
                  depositStatus: { in: ["paid", "awaiting"] },
                  depositAmount: { gt: 0 },
                },
              ],
            }
          : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { title: { contains: q, mode: "insensitive" as const } },
                    { client: { firstName: { contains: q, mode: "insensitive" as const } } },
                    { client: { lastName: { contains: q, mode: "insensitive" as const } } },
                  ],
                },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        clientId: true,
        createdAt: true,
        estimatedPrice: canManageFinance,
        estimatedPriceMax: canManageFinance,
        title: true,
        status: true,
        kind: true,
        nextAction: true,
        nextActionDueAt: true,
        clientArchivedAt: true,
        depositStatus: true,
        depositAmount: true,
        depositAssignedAppointmentId: true,
        estimatedSessionsMin: true,
        estimatedSessionsMax: true,
        client: { select: { firstName: true, lastName: true } },
        appointments: {
          where: visibleVisit(now),
          select: {
            id: true,
            startsAt: true,
            endsAt: true,
            status: true,
            depositStatus: true,
            depositAmount: true,
            serviceType: true,
          },
          orderBy: { startsAt: "asc" },
        },
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    }),
  ]);
  const clients = contacts.length
    ? await prisma.client.findMany({
        where: { email: { in: contacts.map((item) => item.email) } },
        select: { id: true, email: true },
      })
    : [];
  const byEmail = new Map(clients.map((client) => [client.email, client.id]));
  const records = projects.filter((project) => matchesRequest(project, filter));
  const columns = history ? FLOW_STAGES : FLOW_STAGES.filter((stage) => stage.id !== "finished");
  return (
    <div className="studio-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="studio-eyebrow">{inbox ? "REZERWACJE / SKRZYNKA" : "REALIZACJA / PROJEKTY"}</p>
          <h1 className="studio-page-title">
            {inbox ? "Zgłoszenia" : history ? "Historia projektów" : "Projekty"}
          </h1>
          <p className="studio-page-description">
            {inbox
              ? "Przejrzyj pomysły klientów, przygotuj wycenę i ustal termin."
              : "Prowadź projekt od pierwszego pomysłu do ostatniej sesji."}
          </p>
        </div>
        <Link href="/admin/calendar?action=new" className="studio-primary-link">
          + Projekt i wizyta
        </Link>
      </header>
      <div className="studio-panel flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Widok projektów" className="flow-segment">
          {[
            ["", "Aktywne"],
            ["requests", "Zgłoszenia"],
            ["history", "Historia"],
          ].map(([value, label]) => (
            <Link
              key={label}
              aria-current={(query.view || "") === value ? "page" : undefined}
              className="studio-view-switch"
              href={`${value === "requests" ? "/admin/requests" : "/admin/projects"}?${new URLSearchParams({ ...(value === "history" ? { view: value } : {}), ...(q ? { q } : {}) })}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form className="flex min-w-0 flex-wrap gap-2" action={inbox ? "/admin/requests" : "/admin/projects"}>
          {inbox && <input type="hidden" name="filter" value={filter} />}
          {query.view && <input type="hidden" name="view" value={query.view} />}
          <input
            className="studio-input !w-auto max-w-full"
            name="q"
            aria-label="Szukaj projektu lub klienta"
            placeholder="Projekt lub klient"
            defaultValue={q}
          />
          <button className="studio-secondary-link" type="submit">
            Szukaj
          </button>
        </form>
      </div>
      {inbox && (
        <nav aria-label="Filtry zgłoszeń" className="flow-filter">
          {requestFilters.map(([id, label]) => (
            <Link
              key={id}
              href={"/admin/requests?" + new URLSearchParams({ filter: id, ...(q ? { q } : {}) })}
              aria-current={filter === id ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
          {showContacts && !contacts.length && filter !== "contact" && (
            <Link href="/admin/messages#contact-history">Historia zapytań</Link>
          )}
          <Link className="ml-auto" href="/admin/clients">
            Klienci →
          </Link>
        </nav>
      )}
      {showContacts && (contacts.length > 0 || filter === "contact") && (
        <ContactInquiries
          inquiries={contacts.map((item) => ({
            ...item,
            createdAt: item.createdAt.toISOString(),
            clientId: byEmail.get(item.email),
          }))}
        />
      )}
      {!inbox && (
        <div className="flow-between">
          <p className="text-sm text-ink-grey">Liczba projektów · {records.length}</p>
          <Link className="flow-link" href="/admin/clients">
            Klienci i nowe projekty →
          </Link>
        </div>
      )}
      <div className={inbox ? "flow-inbox" : "flow-board"} aria-label="Etapy projektów">
        {columns.map((stage) => {
          const items = records.filter((project) => flowStage(project.status) === stage.id);
          if ((stage.id === "unknown" || history || inbox) && !items.length) return null;
          return (
            <section
              key={stage.id}
              className={inbox ? "studio-panel" : "flow-board-column"}
              aria-label={stage.label}
            >
              <h2 className="flex items-center justify-between gap-2 font-semibold">
                {stage.label}
                <span className="text-sm text-ink-grey">{items.length}</span>
              </h2>
              {items.map((project) => {
                const next = project.appointments.find(
                  (visit) =>
                    visit.endsAt >= now && ["requested", "proposed", "confirmed"].includes(visit.status),
                );
                const pending = project.appointments.filter((visit) =>
                  ["requested", "proposed"].includes(visit.status),
                );
                const finished = project.appointments.filter(
                  (visit) =>
                    visit.status === "completed" &&
                    project.kind === "tattoo" &&
                    (!visit.serviceType || visit.serviceType === "tattoo"),
                ).length;
                return (
                  <article className={inbox ? "flow-request" : "flow-board-card"} key={project.id}>
                    <Link href={flowProjectHref(project.clientId, project.id)} className="block min-w-0">
                      {inbox && (
                        <FlowAvatar name={project.client.firstName + " " + project.client.lastName} />
                      )}
                      <p className="text-xs text-ink-grey">
                        {project.client.firstName} {project.client.lastName}
                      </p>
                      <h3 className="mt-1 break-words font-semibold">{project.title}</h3>
                      {inbox && (
                        <time className="text-xs text-ink-grey" dateTime={project.createdAt.toISOString()}>
                          {formatCoolinkDateTime(project.createdAt, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      )}
                      <div className="mt-2">
                        <StatusBadge status={project.status}>
                          {isProjectStatus(project.status)
                            ? ADMIN_STATUS_LABEL[project.status]
                            : "Do weryfikacji"}
                        </StatusBadge>
                      </div>
                      {project.clientArchivedAt && (
                        <p className="mt-2 text-xs text-ink-grey">W archiwum klienta</p>
                      )}
                      {project.kind === "tattoo" && (!inbox || finished > 0) && (
                        <SessionProgress project={project} completed={finished} />
                      )}
                      {canManageFinance && project.estimatedPrice != null && (
                        <p className="text-xs font-medium">
                          Wycena · {project.estimatedPrice}
                          {project.estimatedPriceMax && project.estimatedPriceMax !== project.estimatedPrice
                            ? "–" + project.estimatedPriceMax
                            : ""}{" "}
                          zł
                        </p>
                      )}
                      {project.nextAction && (
                        <p className="mt-2 break-words text-sm text-ink-gold">{project.nextAction}</p>
                      )}
                      {project.nextActionDueAt && (
                        <p className="mt-1 text-xs text-ink-grey">
                          Do: {formatCoolinkDateTime(project.nextActionDueAt)}
                        </p>
                      )}
                    </Link>
                    {inbox && (
                      <div className="flow-request-actions" aria-label="Obsługa zgłoszenia">
                        <p className="text-xs text-ink-grey">
                          {project.status === "awaiting_deposit"
                            ? "Sprawdź zadatek przed potwierdzeniem"
                            : project.status === "date_proposed"
                              ? "Sprawdź odpowiedź klienta"
                              : "Ustal szczegóły i termin"}
                        </p>
                        {canManageFinance &&
                          project.appointments
                            .filter(
                              (visit) =>
                                visit.depositStatus === "awaiting" &&
                                !["cancelled", "no_show"].includes(visit.status),
                            )
                            .map((visit) => (
                              <Link
                                key={`deposit-${visit.id}`}
                                className="studio-secondary-link w-full"
                                href={`/admin/calendar?appointment=${visit.id}&action=settlement`}
                              >
                                Zadatek do sprawdzenia
                                {visit.depositAmount != null ? ` · ${visit.depositAmount} zł` : ""} ·{" "}
                                {formatCoolinkDateTime(visit.startsAt)}
                              </Link>
                            ))}
                        {canManageFinance &&
                          !project.depositAssignedAppointmentId &&
                          ["paid", "awaiting"].includes(project.depositStatus) &&
                          (project.depositAmount ?? 0) > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs text-ink-gold">
                                Zadatek projektu: {project.depositAmount} zł · wymaga przypisania do właściwej
                                sesji. Nie proś o drugą wpłatę.
                              </p>
                              {project.appointments
                                .filter((visit) => !["cancelled", "no_show"].includes(visit.status))
                                .map((visit) => (
                                  <Link
                                    key={`legacy-${visit.id}`}
                                    className="studio-secondary-link w-full"
                                    href={`/admin/calendar?appointment=${visit.id}&action=settlement`}
                                  >
                                    Sprawdź przypisanie · {formatCoolinkDateTime(visit.startsAt)}
                                  </Link>
                                ))}
                            </div>
                          )}
                        {pending.map((visit) => (
                          <Link
                            key={visit.id}
                            className="studio-secondary-link w-full"
                            href={`/admin/calendar?appointment=${visit.id}`}
                          >
                            {visit.status === "requested" ? "Rozpatrz prośbę" : "Sprawdź propozycję"} ·{" "}
                            {formatCoolinkDateTime(visit.startsAt)}
                          </Link>
                        ))}
                        <Link
                          className="studio-secondary-link w-full"
                          href={`/admin/clients/${encodeURIComponent(project.clientId)}?view=messages&chat=${encodeURIComponent(project.id)}`}
                        >
                          Napisz do klienta
                        </Link>
                        <Link
                          className="studio-primary-link w-full"
                          href={`${flowProjectHref(project.clientId, project.id)}&action=proposal`}
                        >
                          Zaproponuj termin
                        </Link>
                      </div>
                    )}
                    {!inbox && next && (
                      <Link
                        className="studio-secondary-link mt-3 w-full"
                        href={`/admin/calendar?appointment=${next.id}`}
                      >
                        Wizyta · {formatCoolinkDateTime(next.startsAt)}
                      </Link>
                    )}
                    <div className={inbox ? "flow-request-tools" : "mt-3 flex flex-wrap gap-2"}>
                      <Link
                        className="studio-secondary-link"
                        href={`${flowProjectHref(project.clientId, project.id)}&action=inspirations`}
                      >
                        Inspiracje
                      </Link>
                      {canManageFinance && !history && (
                        <Link
                          className="studio-secondary-link"
                          href={`${flowProjectHref(project.clientId, project.id)}&action=estimate`}
                        >
                          Wycena
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
              {!items.length && (
                <p className="rounded-lg border border-dashed border-ink-white/15 p-3 text-xs text-ink-grey">
                  Brak projektów na tym etapie.
                </p>
              )}
            </section>
          );
        })}
      </div>
      {!records.length && !contacts.length && (
        <p className="studio-panel flow-empty">
          {inbox ? "Brak zgłoszeń w tym widoku." : "Nie znaleziono projektów."}
        </p>
      )}
    </div>
  );
}
