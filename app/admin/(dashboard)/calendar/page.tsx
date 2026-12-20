import { prisma } from "@/lib/prisma";
import NewAppointmentForm from "@/components/admin/NewAppointmentForm";
import CalendarHub from "@/components/admin/CalendarHub";
import { normalizeCalendarBlockRange } from "@/lib/dateTime";
import { normalizeEventImageUrls } from "@/lib/calendarEventMedia";
import { normalizeBookingBufferRules } from "@/lib/bookingRules";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ appointment?: string; date?: string; project?: string; view?: string; action?: string }> }) {
  const query = await searchParams;
  const parsedDate = typeof query.date === "string" && query.date.length <= 40 ? new Date(query.date) : null;
  const initialDate = parsedDate && Number.isFinite(parsedDate.getTime()) ? parsedDate.toISOString() : undefined;
  const initialAppointmentId = typeof query.appointment === "string" ? query.appointment : undefined;
  const from = new Date();
  from.setMonth(from.getMonth() - 1);
  const [appointments, projects, blocks, slots, promotions, events, clients, settings] = await Promise.all([
    // Cancelled appointments remain in client/project history, but do not take
    // part in the operational calendar dataset.
    prisma.appointment.findMany({ include: { project: { include: { client: true } } }, where: { OR: [{ endsAt: { gte: from } }, ...(initialAppointmentId ? [{ id: initialAppointmentId }] : [])], status: { not: "cancelled" }, NOT: { status: "proposed", waitlistOffer: { is: { offerExpiresAt: { lte: new Date() } } } } }, orderBy: { startsAt: "asc" } }),
    prisma.tattooProject.findMany({ where: { clientArchivedAt: null, status: { notIn: ["completed", "cancelled"] } }, include: { client: true }, orderBy: { updatedAt: "desc" } }),
    prisma.availabilityBlock.findMany({ where: { endsAt: { gte: from } }, orderBy: { startsAt: "asc" } }),
    prisma.availableSlot.findMany({ where: { endsAt: { gte: from } }, orderBy: { startsAt: "asc" } }),
    prisma.promotion.findMany({ where: { OR: [{ campaignStatus: null }, { campaignStatus: "approved" }], endsAt: { gte: from } }, orderBy: { startsAt: "asc" } }),
    prisma.calendarEvent.findMany({ where: { endsAt: { gte: from }, OR: [{ googleCalendarSync: { is: null } }, { googleCalendarSync: { is: { syncStatus: { notIn: ["INACTIVE", "DELETED_REMOTE"] }, connection: { active: true } } } }] }, include: { googleCalendarSync: { select: { syncStatus: true } } }, orderBy: { startsAt: "asc" } }),
    prisma.client.findMany({ include: { projects: { select: { id: true, title: true }, orderBy: { updatedAt: "desc" } } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
    prisma.siteSetting.findMany({ where: { key: { in: ["booking_buffer_minutes", "booking_buffer_rules", "calendar_visible_months", "calendar_default_free_start", "calendar_default_free_end"] } }, select: { key: true, value: true } }),
  ]);
  const projectOptions = projects.map((project) => ({ id: project.id, title: project.title, client: { id: project.client.id, firstName: project.client.firstName, lastName: project.client.lastName } }));
  const initialProject = typeof query.project === "string" && !initialAppointmentId ? projectOptions.find(project => project.id === query.project) : undefined;
  const setting = new Map(settings.map((item) => [item.key, item.value]));

  let rawBufferRules: unknown = null; try { rawBufferRules = JSON.parse(setting.get("booking_buffer_rules") || "null"); } catch { rawBufferRules = null; }
  return <div className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="studio-eyebrow">TERMINARZ STUDIA</p><h1 className="studio-page-title">Kalendarz wizyt</h1></div><NewAppointmentForm key={initialProject?.id ?? (query.action === "new" ? "create" : "calendar")} initiallyOpen={query.action === "new" && !initialAppointmentId} initialProject={initialProject} projects={projectOptions} clients={clients.map((client) => ({ id: client.id, firstName: client.firstName, lastName: client.lastName }))} /></div>
    <CalendarHub key={query.view === "day" ? "day":"calendar"} initialDay={query.view === "day"} initialSettlement={query.action === "settlement"} initialDate={initialDate} initialAppointmentId={initialAppointmentId} stats={{ appointments: appointments.length, blocks: blocks.length, newProjects: projects.filter((project) => ["inquiry", "reviewing"].includes(project.status)).length }} appointments={appointments.map((appointment) => ({ id: appointment.id, startsAt: appointment.startsAt.toISOString(), endsAt: appointment.endsAt.toISOString(), status: appointment.status, price: appointment.price, notes: appointment.notes, serviceType: appointment.serviceType, workstation: appointment.workstation, clientId: appointment.project.clientId, clientName: `${appointment.project.client.firstName} ${appointment.project.client.lastName}`, projectTitle: appointment.project.title }))} blocks={blocks.map((block) => { const range = normalizeCalendarBlockRange(block); return { id: block.id, startsAt: range.startsAt.toISOString(), endsAt: range.endsAt.toISOString(), reason: block.reason }; })} slots={slots.map((item) => ({ id: item.id, startsAt: item.startsAt.toISOString(), endsAt: item.endsAt.toISOString(), title: item.title, description: item.description, color: item.color, icon: item.icon, isPublic: item.isPublic }))} promotions={promotions.map((item) => ({ id: item.id, title: item.title, description: item.description, badge: item.badge, startsAt: item.startsAt.toISOString(), endsAt: item.endsAt.toISOString(), color: item.color, icon: item.icon, isPublic: item.isPublic, active: item.active }))} events={events.map((item) => ({ id: item.id, title: item.title, description: item.description, startsAt: item.startsAt.toISOString(), endsAt: item.endsAt.toISOString(), allDay: item.allDay, color: item.color, icon: item.icon, label: item.label, isPublic: item.isPublic, imageUrls: normalizeEventImageUrls(item.imageUrls), google: Boolean(item.googleCalendarSync), syncStatus: item.googleCalendarSync?.syncStatus ?? null }))} bufferMinutes={Number(setting.get("booking_buffer_minutes")) || 30} bufferRules={normalizeBookingBufferRules(rawBufferRules)} visibleMonths={Math.min(12, Math.max(1, Number(setting.get("calendar_visible_months")) || 3))} defaultFreeStart={setting.get("calendar_default_free_start") || "10:00"} defaultFreeEnd={setting.get("calendar_default_free_end") || "18:00"} />
  </div>;
}
