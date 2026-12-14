"use client";

import { contactEmailHref } from "@/lib/contactEmail";
import Link from "next/link";
import AdminSections from "@/components/admin/AdminSections";
import type { SectionLayout } from "@/lib/adminSectionLayout";
import { useMemo, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AppButton from "@/components/ui/AppButton";
import AppModal from "@/components/ui/AppModal";
import ProjectManager from "@/components/admin/ProjectManager";
import ProjectSessionsManager from "@/components/admin/ProjectSessionsManager";
import ProjectChat from "@/components/projects/ProjectChat";
import NewAppointmentForm from "@/components/admin/NewAppointmentForm";
import { useToast } from "@/components/admin/ToastProvider";
import { projectStatusLabel } from "@/lib/workflowStatus";
import StatusBadge from "@/components/ui/StatusBadge";
import ActionIcon from "@/components/ui/ActionIcon";
import ConfirmModal from "@/components/ui/ConfirmModal";

import { LEAD_SOURCES, LEAD_SOURCE_LABEL, type LeadSource } from "@/lib/leadSource";
import type { MessageTemplate } from "@/lib/messageTemplates";
import { formatCoolinkDateTime } from "@/lib/dateTime";

type Project = {
  id: string;
  title: string;
  description: string;
  kind: string;
  consultationMode: string | null;
  status: string;
  clientArchived: boolean;
  internalNotes: string | null;
  nextAction: string | null;
  nextActionDueAt: string | null;
  estimatedPrice: number | null;
  estimatedPriceMax: number | null;
  estimatedSessionsMin: number | null;
  estimatedSessionsMax: number | null;
  sessionPriceCents: number | null;
  finalPrice: number | null;
  depositStatus: string;
  depositAmount: number | null;
  depositPaymentMethod: string | null;
  appointments: {
    id: string;
    startsAt: string;
    endsAt: string;
    status: string;
    serviceType: string | null;
    notes: string | null;
    price: number | null;
    createdAt: string;
  }[];
  activities: { id: string; message: string; createdAt: string }[];
  images: { id: string; url: string; caption: string | null; createdAt: string }[];
  messages: {
    id: string;
    author: string;
    body: string;
    createdAt: string;
    readAt: string | null;
    attachment: { id: string; caption: string | null; url?: string } | null;
  }[];
};
type Client = {
  leadSource: string | null;
  emailLinked: boolean;
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  tags: string;
  notes: string | null;
};
type DirectMessage = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  attachment: null;
};
const views = ["summary", "projects", "appointments", "messages", "history"] as const;
type View = (typeof views)[number];
const labels: Record<View, string> = {
  summary: "PODSUMOWANIE",
  projects: "TATUAŻE",
  appointments: "WIZYTY",
  messages: "WIADOMOŚCI",
  history: "HISTORIA",
};

export default function ClientWorkspace({
  client,
  projects,
  directMessages,
  messageTemplates,
  canManageFinance,
  canDeleteProject,
  sectionLayout,
  loyaltyProgress,
  loyaltyDetails,
  settleableIds = [],
}: {
  loyaltyProgress?: ReactNode;
  loyaltyDetails?: ReactNode;
  settleableIds?: string[];
  sectionLayout: SectionLayout;
  client: Client;
  projects: Project[];
  directMessages: DirectMessage[];
  messageTemplates: MessageTemplate[];
  canManageFinance: boolean;
  canDeleteProject: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { showToast } = useToast();
  const view = views.includes(params.get("view") as View) ? (params.get("view") as View) : "summary";
  const [editing, setEditing] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(() =>
    view === "projects" ? params.get("project") : null,
  );
  const [values, setValues] = useState(client);
  const [originalNotes, setOriginalNotes] = useState(client.notes);
  const [saving, setSaving] = useState(false);
  const [newProject, setNewProject] = useState(false);
  const [projectValues, setProjectValues] = useState({ title: "", description: "" });
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [hiddenProjectIds, setHiddenProjectIds] = useState<string[]>([]);
  const [selectedChat, setSelectedChat] = useState(() =>
    projects.some((project) => project.id === params.get("chat")) ? params.get("chat")! : "general",
  );
  const details = projects.find((project) => project.id === detailsId) ?? null;
  const setDetails = (project: Project | null) => setDetailsId(project?.id ?? null);
  const nextAppointment = useMemo(
    () =>
      projects
        .flatMap((project) =>
          project.appointments.map((appointment) => ({ ...appointment, project: project.title })),
        )
        .filter(
          (appointment) => new Date(appointment.startsAt) >= new Date() && appointment.status !== "cancelled",
        )
        .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0],
    [projects],
  );
  const activeProjects = projects.filter(
    (project) => !project.clientArchived && !["cancelled", "completed"].includes(project.status),
  );
  const setView = (next: View) => {
    const query = new URLSearchParams(params.toString());
    query.set("view", next);
    query.delete("project");
    query.delete("action");
    query.delete("chat");
    router.push(`${pathname}?${query}`);
  };
  async function save() {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/clients/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, notes: values.notes ?? "", previousNotes: originalNotes }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Nie udało się zapisać danych.");
      setEditing(false);
      showToast("Dane klienta zapisane.");
      router.refresh();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Nie udało się zapisać danych.", "error");
    } finally {
      setSaving(false);
    }
  }
  async function createProject() {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: client.id, ...projectValues }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Nie udało się utworzyć projektu.");
      setNewProject(false);
      setProjectValues({ title: "", description: "" });
      setView("projects");
      showToast("Projekt utworzony.");
      router.refresh();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Nie udało się utworzyć projektu.", "error");
    } finally {
      setSaving(false);
    }
  }
  async function deleteSelectedProject() {
    if (!projectToDelete) return;
    setDeletingProject(true);
    try {
      const response = await fetch(`/api/admin/projects/${projectToDelete.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error((await response.json()).error || "Nie udało się usunąć projektu.");
      setHiddenProjectIds((items) => [...items, projectToDelete.id]);
      if (details?.id === projectToDelete.id) setDetails(null);
      showToast("Projekt został usunięty.");
      setProjectToDelete(null);
      router.refresh();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Nie udało się usunąć projektu.", "error");
    } finally {
      setDeletingProject(false);
    }
  }
  const calendarProjects = projects.map((project) => ({
    id: project.id,
    title: project.title,
    client: { id: client.id, firstName: client.firstName, lastName: client.lastName },
  }));
  const activity = projects
    .flatMap((project) => [
      ...project.activities.map((item) => ({
        id: `activity-${item.id}`,
        message: item.message,
        createdAt: item.createdAt,
        project: project.title,
        category: "HISTORIA",
      })),
      ...project.messages.map((item) => ({
        id: `message-${item.id}`,
        message: item.body || (item.attachment ? "Dodano załącznik do rozmowy." : "Wiadomość"),
        createdAt: item.createdAt,
        project: project.title,
        category: "CZAT",
      })),
      ...project.images.map((item) => ({
        id: `image-${item.id}`,
        message: item.caption || "Dodano inspirację.",
        createdAt: item.createdAt,
        project: project.title,
        category: "INSPIRACJA",
      })),
      ...project.appointments.map((item) => ({
        id: `appointment-${item.id}`,
        message: `${formatCoolinkDateTime(item.startsAt)} · ${item.status}`,
        createdAt: item.createdAt,
        project: project.title,
        category: "TERMIN",
      })),
    ])
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  return (
    <section className="studio-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="studio-eyebrow">KLIENT</p>
          <div data-testid="client-identity" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
            <h1 className="studio-page-title break-words">
              {client.firstName} {client.lastName}
            </h1>
            {loyaltyProgress}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <NewAppointmentForm
            projects={calendarProjects}
            fixedClient={{ id: client.id, firstName: client.firstName, lastName: client.lastName }}
            label="WIZYTA"
          />
          <AppButton variant="secondary" onClick={() => setNewProject(true)}>
            TATUAŻ
          </AppButton>
          <AppButton variant="secondary" onClick={() => setView("messages")}>
            NAPISZ WIADOMOŚĆ
          </AppButton>
        </div>
      </div>
      {loyaltyDetails}
      <nav
        aria-label="Widoki klienta"
        className="flex gap-1 overflow-x-auto border-y border-ink-white/10 py-2"
      >
        {views.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setView(item)}
            className={`shrink-0 px-3 py-2 text-[11px] tracking-[.08em] ${view === item ? "border-b-2 border-ink-gold text-ink-gold" : "text-ink-grey hover:text-ink-white"}`}
          >
            {labels[item]}
          </button>
        ))}
      </nav>
      {view === "summary" && (
        <AdminSections
          scope="client"
          masonry
          initial={
            sectionLayout.order.length
              ? sectionLayout
              : {
                  ...sectionLayout,
                  order: ["summary-1", "summary-2", "summary-chat", "summary-0", "summary-3"],
                }
          }
          sections={[
            {
              id: "summary-0",
              title: "Dane klienta",
              content: (
                <article className="border border-ink-white/15 bg-ink-charcoal/20 p-5">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] tracking-widest text-ink-gold">DANE KLIENTA</p>
                      <a
                        className="mt-2 block break-all py-2 text-sm text-ink-gold underline"
                        href={contactEmailHref(client.email)}
                      >
                        {client.email}
                      </a>
                      {client.phone && /^\+?[\d\s()-]+$/.test(client.phone) ? (
                        <a
                          className="block py-2 text-sm text-ink-gold underline"
                          href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}
                        >
                          {client.phone}
                        </a>
                      ) : (
                        <p className="break-all text-sm text-ink-grey">{client.phone || "Brak telefonu"}</p>
                      )}
                      <p className="mt-3 text-xs text-ink-grey">{client.tags || "Bez tagów"}</p>
                      <p className="mt-3 text-xs text-ink-grey">
                        Źródło zgłoszenia:{" "}
                        {LEAD_SOURCE_LABEL[client.leadSource as LeadSource] ?? "Nie podano"}
                      </p>
                    </div>
                    <AppButton
                      variant="ghost"
                      onClick={() => {
                        setValues(client);
                        setOriginalNotes(client.notes);
                        setEditing(true);
                      }}
                    >
                      EDYTUJ DANE
                    </AppButton>
                  </div>
                  <h3 className="mt-4 text-xs text-ink-gold">Notatki o kliencie</h3>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                    {client.notes || "Brak notatek"}
                  </p>
                </article>
              ),
            },
            {
              id: "summary-1",
              title: "Najbliższa wizyta",
              content: (
                <article className="border border-ink-white/15 bg-ink-charcoal/20 p-5">
                  <p className="text-[10px] tracking-widest text-ink-gold">NAJBLIŻSZA WIZYTA</p>
                  {nextAppointment ? (
                    <>
                      <p className="mt-3 text-lg">{formatCoolinkDateTime(nextAppointment.startsAt)}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <p className="text-sm text-ink-grey">{nextAppointment.project}</p>
                        <StatusBadge status={nextAppointment.status} />
                      </div>
                      <a
                        href={`/admin/calendar?appointment=${nextAppointment.id}`}
                        className="studio-primary-link mt-3"
                      >
                        Otwórz wizytę
                      </a>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-ink-grey">Brak zaplanowanej wizyty.</p>
                  )}
                </article>
              ),
            },
            {
              id: "summary-2",
              title: "Aktywne tatuaże",
              content: (
                <article className="border border-ink-white/15 bg-ink-charcoal/20 p-5">
                  <p className="text-[10px] tracking-widest text-ink-gold">AKTYWNE PROJEKTY</p>
                  <p className="mt-3 font-display text-3xl">{activeProjects.length}</p>
                  <p className="mt-1 text-sm text-ink-grey">
                    {activeProjects[0]?.title || "Brak aktywnego tatuażu"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeProjects.slice(0, 4).map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => setDetails(project)}
                        className="studio-view-switch"
                      >
                        {project.title} →
                      </button>
                    ))}
                  </div>
                </article>
              ),
            },
            {
              id: "summary-chat",
              title: "Rozmowa",
              content: (
                <article className="p-4">
                  <p className="text-sm text-ink-grey">
                    {[...directMessages, ...projects.flatMap((p) => p.messages)].sort(
                      (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
                    )[0]?.body || "Brak wiadomości."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setView("messages")}
                    className="studio-primary-link mt-3"
                  >
                    Otwórz rozmowę
                  </button>
                </article>
              ),
            },
            {
              id: "summary-3",
              title: "Ostatnia aktywność",
              content: (
                <article className="border border-ink-white/15 bg-ink-charcoal/20 p-5">
                  <p className="text-[10px] tracking-widest text-ink-gold">OSTATNIA AKTYWNOŚĆ</p>
                  <div className="mt-3 space-y-2">
                    {activity.slice(0, 3).map((item) => (
                      <p key={item.id} className="text-sm text-ink-grey">
                        {item.message}
                      </p>
                    ))}
                    {!activity.length && <p className="text-sm text-ink-grey">Brak wpisów.</p>}
                  </div>
                </article>
              ),
            },
          ]}
        />
      )}
      {view === "projects" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {projects
            .filter((project) => !hiddenProjectIds.includes(project.id))
            .map((project) => (
              <article
                key={project.id}
                className="studio-panel relative overflow-hidden p-0 transition-colors hover:border-ink-gold"
              >
                <button
                  type="button"
                  onClick={() => setDetails(project)}
                  className="block h-full w-full p-3 pr-12 text-left"
                >
                  <div className="flex justify-between gap-3">
                    <div className="min-w-0">
                      {project.kind === "consultation" && (
                        <span className="mb-1 inline-block border border-blue-400/40 px-1.5 py-0.5 text-[9px] text-blue-200">
                          KONSULTACJA
                        </span>
                      )}
                      <h2 className="truncate font-display text-lg">{project.title}</h2>
                    </div>
                    <StatusBadge status={project.status}>{projectStatusLabel(project.status)}</StatusBadge>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[11px] text-ink-grey">{project.description}</p>
                  {project.nextAction && (
                    <p className="mt-2 line-clamp-1 border-l-2 border-ink-gold pl-2 text-[11px] text-ink-white">
                      Następne: {project.nextAction}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-1 text-[10px] text-ink-grey">
                    Sesje: {project.appointments.length}
                  </p>
                </button>
                {canDeleteProject && (
                  <ActionIcon
                    icon={Trash2}
                    disabled
                    label="Trwałe kasowanie wyłączone — historię należy zachować"
                    tone="destructive"
                    className="absolute right-2 top-2 z-10"
                    onClick={() => setProjectToDelete(project)}
                  />
                )}
              </article>
            ))}
          {!projects.filter((project) => !hiddenProjectIds.includes(project.id)).length && (
            <p className="text-sm text-ink-grey">Brak projektów klienta.</p>
          )}
        </div>
      )}
      {view === "appointments" && (
        <div className="space-y-5">
          {projects.map((project) => (
            <ProjectSessionsManager
              key={project.id}
              title={project.title}
              clientId={canManageFinance ? client.id : undefined}
              settleableIds={settleableIds}
              sessions={project.appointments.map((item) => ({
                ...item,
                startsAt: new Date(item.startsAt),
                endsAt: new Date(item.endsAt),
              }))}
            />
          ))}
          {!projects.length && <p className="text-sm text-ink-grey">Brak wizyt.</p>}
        </div>
      )}
      {view === "messages" && (
        <div className="space-y-3">
          <label className="block text-[10px] tracking-[.12em] text-ink-grey">
            WYBIERZ CZAT
            <select
              value={selectedChat}
              onChange={(event) => setSelectedChat(event.target.value)}
              className="mt-2 w-full max-w-md border border-ink-white/20 bg-ink-black px-3 py-2.5 text-sm normal-case tracking-normal text-ink-white"
            >
              <option value="general">Wiadomość ogólna</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>
          {selectedChat === "general" ? (
            <ProjectChat
              key={`direct-${client.id}`}
              apiPath={`/api/admin/clients/${client.id}/messages`}
              role="admin"
              initial={directMessages}
              templates={messageTemplates}
              autoFocus
              title="Wiadomość ogólna"
              subtitle="BEZ PRZYPISANIA DO PROJEKTU"
              emptyDescription="Napisz pierwszą wiadomość. Po wysłaniu klient odpowie w tym samym czacie."
              allowAttachments
            />
          ) : (
            (() => {
              const project = projects.find((item) => item.id === selectedChat);
              return project ? (
                <ProjectChat
                  key={project.id}
                  projectId={project.id}
                  role="admin"
                  initial={project.messages}
                  templates={messageTemplates}
                  title={project.title}
                  subtitle="CZAT PROJEKTU"
                  emptyDescription="Napisz pierwszą wiadomość dotyczącą tego projektu."
                />
              ) : null;
            })()
          )}
        </div>
      )}
      {view === "history" && (
        <div className="space-y-3">
          {activity.map((item) => (
            <article key={item.id} className="border-l border-ink-gold/50 pl-4">
              <p className="text-[9px] tracking-[.1em] text-ink-gold">{item.category}</p>
              <p className="mt-1 text-sm">{item.message}</p>
              <p className="mt-1 text-xs text-ink-grey">
                {item.project} · {formatCoolinkDateTime(item.createdAt)}
              </p>
            </article>
          ))}
          {!activity.length && (
            <p className="text-sm text-ink-grey">Historia pojawi się po pierwszych działaniach.</p>
          )}
        </div>
      )}
      {editing && (
        <AppModal
          title="Edytuj dane klienta"
          onClose={() => setEditing(false)}
          footer={
            <div className="flex justify-end gap-2">
              <AppButton variant="ghost" onClick={() => setEditing(false)}>
                ANULUJ
              </AppButton>
              <AppButton disabled={saving} onClick={save}>
                {saving ? "ZAPIS…" : "ZAPISZ"}
              </AppButton>
            </div>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {(["firstName", "lastName", "email", "phone", "tags"] as const).map((field) => (
              <label
                key={field}
                className={`text-xs text-ink-grey ${field === "tags" ? "sm:col-span-2" : ""}`}
              >
                {
                  (
                    {
                      firstName: "IMIĘ",
                      lastName: "NAZWISKO",
                      email: "E-MAIL",
                      phone: "TELEFON",
                      tags: "TAGI",
                    } as const
                  )[field]
                }
                <input
                  readOnly={field === "email" && client.emailLinked}
                  aria-describedby={field === "email" && client.emailLinked ? "linked-email-note" : undefined}
                  value={values[field] || ""}
                  onChange={(event) => setValues({ ...values, [field]: event.target.value })}
                  className="mt-2 w-full border border-ink-white/20 bg-transparent p-3 text-sm text-ink-white"
                />
                {field === "email" && client.emailLinked && (
                  <span id="linked-email-note" className="mt-1 block text-xs text-ink-grey">
                    Adres konta logowania — zmiana w karcie klienta jest zablokowana.
                  </span>
                )}
              </label>
            ))}
            <label className="text-xs text-ink-grey sm:col-span-2">
              NOTATKI O KLIENCIE
              <textarea
                maxLength={4000}
                rows={4}
                value={values.notes ?? ""}
                onChange={(event) => setValues({ ...values, notes: event.target.value })}
                className="studio-input mt-2"
                aria-describedby="notes-export"
              />
            </label>
            <p className="text-xs text-ink-grey sm:col-span-2" id="notes-export">
              Klient może pobrać notatki w eksporcie swoich danych.
            </p>
            <label className="text-xs text-ink-grey sm:col-span-2">
              ŹRÓDŁO ZGŁOSZENIA
              <select
                aria-label="ŹRÓDŁO ZGŁOSZENIA"
                value={values.leadSource ?? ""}
                onChange={(event) => setValues({ ...values, leadSource: event.target.value || null })}
                className="mt-2 w-full border border-ink-white/20 bg-ink-black p-3 text-sm text-ink-white"
              >
                <option value="">Nie podano</option>
                {LEAD_SOURCES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </AppModal>
      )}
      {newProject && (
        <AppModal
          title="Nowy projekt"
          subtitle={`Projekt dla ${client.firstName} ${client.lastName}`}
          onClose={() => setNewProject(false)}
          footer={
            <div className="flex justify-end gap-2">
              <AppButton variant="ghost" onClick={() => setNewProject(false)}>
                ANULUJ
              </AppButton>
              <AppButton
                disabled={saving || !projectValues.title.trim() || !projectValues.description.trim()}
                onClick={createProject}
              >
                {saving ? "ZAPIS…" : "UTWÓRZ PROJEKT"}
              </AppButton>
            </div>
          }
        >
          <div className="grid gap-4">
            <label className="text-xs text-ink-grey">
              NAZWA
              <input
                value={projectValues.title}
                onChange={(event) => setProjectValues({ ...projectValues, title: event.target.value })}
                className="mt-2 w-full border border-ink-white/20 bg-transparent p-3 text-sm text-ink-white"
              />
            </label>
            <label className="text-xs text-ink-grey">
              OPIS
              <textarea
                rows={5}
                value={projectValues.description}
                onChange={(event) => setProjectValues({ ...projectValues, description: event.target.value })}
                className="mt-2 w-full border border-ink-white/20 bg-transparent p-3 text-sm text-ink-white"
              />
            </label>
          </div>
        </AppModal>
      )}
      {details && (
        <AppModal
          presentation="drawer"
          title={details.title}
          subtitle={details.kind === "consultation" ? "Obsługa konsultacji" : "Tatuaż i jego sesje"}
          size="xl"
          onClose={() => setDetails(null)}
        >
          <section className="studio-panel mb-4 space-y-3" aria-label="Sesje i działania projektu">
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold">Sesje i działania</h3>
              <span className="text-xs text-ink-grey">
                {
                  details.appointments.filter(
                    (visit) =>
                      visit.status === "completed" &&
                      (details.kind === "consultation" ||
                        !visit.serviceType ||
                        visit.serviceType === "tattoo"),
                  ).length
                }{" "}
                zakończonych ·{" "}
                {
                  details.appointments.filter((visit) =>
                    ["requested", "proposed", "confirmed"].includes(visit.status),
                  ).length
                }{" "}
                aktywnych
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {!details.clientArchived && !["completed", "cancelled"].includes(details.status) && (
                <Link
                  className="studio-primary-link"
                  href={`/admin/calendar?project=${encodeURIComponent(details.id)}`}
                >
                  Zaplanuj kolejną sesję
                </Link>
              )}
              <button
                type="button"
                className="studio-secondary-link"
                onClick={() => {
                  setDetails(null);
                  router.push(`${pathname}?view=messages&chat=${encodeURIComponent(details.id)}`);
                }}
              >
                Rozmowa o projekcie
              </button>
              <button
                type="button"
                className="studio-secondary-link"
                onClick={() => {
                  setDetails(null);
                  setView("appointments");
                }}
              >
                Wszystkie sesje i rozliczenia
              </button>
            </div>
            {details.appointments
              .filter((visit) => visit.status !== "cancelled")
              .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
              .map((visit) => (
                <div key={visit.id} className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/calendar?appointment=${encodeURIComponent(visit.id)}`}
                    className="flex flex-1 flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-white/10 p-3 text-sm hover:border-ink-gold"
                  >
                    <span>{formatCoolinkDateTime(visit.startsAt)}</span>
                    <StatusBadge status={visit.status} />
                  </Link>
                  {details.kind === "tattoo" &&
                    (!visit.serviceType || visit.serviceType === "tattoo") &&
                    ["confirmed", "completed"].includes(visit.status) && (
                      <Link
                        className="studio-secondary-link"
                        href={`/admin/appointments/${encodeURIComponent(visit.id)}/documents`}
                      >
                        Dokumenty sesji
                      </Link>
                    )}
                </div>
              ))}
          </section>
          <ProjectManager
            initialSection={params.get("project") === details.id ? params.get("action") : null}
            initialProposalOpen={params.get("project") === details.id && params.get("action") === "proposal"}
            id={details.id}
            clientId={client.id}
            initialTitle={details.title}
            initialDescription={details.description}
            initialKind={details.kind}
            consultationMode={details.consultationMode}
            initialStatus={details.status}
            initialNotes={details.internalNotes}
            initialNextAction={details.nextAction}
            initialNextActionDueAt={details.nextActionDueAt}
            estimatedSessionsMin={details.estimatedSessionsMin}
            estimatedSessionsMax={details.estimatedSessionsMax}
            sessionPriceCents={details.sessionPriceCents}
            estimatedPrice={details.estimatedPrice}
            estimatedPriceMax={details.estimatedPriceMax}
            finalPrice={details.finalPrice}
            canManageFinance={canManageFinance}
            canDeleteProject={canDeleteProject}
            initialImages={details.images}
          />
        </AppModal>
      )}
      {projectToDelete && (
        <ConfirmModal
          message={`Usunąć projekt „${projectToDelete.title}” na stałe? Znikną także jego wizyty, rozmowa i inspiracje.`}
          onConfirm={() => {
            void deleteSelectedProject();
          }}
          onCancel={() => {
            if (!deletingProject) setProjectToDelete(null);
          }}
          pending={deletingProject}
          pendingLabel="USUWANIE…"
        />
      )}
    </section>
  );
}
