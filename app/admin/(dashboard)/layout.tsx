import { redirect } from "next/navigation";
import { messageRecipient, visibleMessages } from "@/lib/messageVisibility";
import { getCurrentAdmin } from "@/lib/auth";
import { getSiteContent } from "@/lib/content";
import Sidebar from "@/components/admin/Sidebar";
import Topbar from "@/components/admin/Topbar";
import { ToastProvider } from "@/components/admin/ToastProvider";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import { prisma } from "@/lib/prisma";

// Middleware already blocks unauthenticated requests to everything under
// /admin, so by the time this layout renders we always have a session —
// this just fetches display info (email) for the topbar.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const visible = visibleMessages(messageRecipient("admin", admin.id));
  const [content, unreadProjectMessages, unreadDirectMessages, unreadNotifications, inbox, directInbox, notifications, appointmentRequests, newProjects] = await Promise.all([getSiteContent(), prisma.projectMessage.count({ where: { ...visible, author: "client", readAt: null } }), prisma.directMessage.count({ where: { ...visible, author: "client", readAt: null } }), prisma.contactMessage.count({ where: { isRead: false } }), prisma.projectMessage.findMany({ where: { ...visible, author: "client" }, include: { project: { include: { client: { select: { id: true, firstName: true, lastName: true } } } } }, orderBy: { createdAt: "desc" }, take: 100 }), prisma.directMessage.findMany({ where: { ...visible, author: "client" }, include: { client: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" }, take: 100 }), prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 8 }), prisma.appointment.findMany({ where: { status: "requested", project: { clientArchivedAt: null } }, include: { project: { include: { client: { select: { firstName: true, lastName: true } } } } }, orderBy: { startsAt: "asc" }, take: 100 }), prisma.tattooProject.count({ where: { status: "inquiry", clientArchivedAt: null } })]);
  const conversations = Array.from(new Map([...inbox].reverse().map((item) => [item.projectId, item])).values());
  const directConversations = Array.from(new Map([...directInbox].reverse().map((item) => [item.clientId, item])).values());
  const messageItems = [
    ...conversations.map((item) => ({ id: item.id, projectId: item.projectId, clientId: item.project.client.id, client: `${item.project.client.firstName} ${item.project.client.lastName}`, project: item.project.title, body: item.body || "Załączona inspiracja", createdAt: item.createdAt.toISOString(), unread: !item.readAt })),
    ...directConversations.map((item) => ({ id: `direct:${item.id}`, clientId: item.client.id, client: `${item.client.firstName} ${item.client.lastName}`, project: "Wiadomość ogólna", body: item.body, createdAt: item.createdAt.toISOString(), unread: !item.readAt })),
  ].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 8);

  return (
    <ToastProvider>
      <div className="admin-shell flex min-h-screen bg-ink-black text-ink-white">
        <a href="#workspace" className="studio-skip-link">Przejdź do treści</a>
        <Sidebar logoUrl={content.brand.logoUrl} role={admin.role} name={admin.name?.trim() || admin.email} requests={newProjects + unreadNotifications} messages={unreadProjectMessages + unreadDirectMessages} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar adminName={admin.name?.trim() || admin.email} newProjects={newProjects} appointmentRequests={appointmentRequests.map(visit => ({ id: visit.id, title: `${visit.project.client.firstName} ${visit.project.client.lastName} · ${visit.project.title}`, body: `Proponowany termin: ${formatCoolinkDateTime(visit.startsAt)}`, href: `/admin/calendar?appointment=${encodeURIComponent(visit.id)}` }))} adminEmail={admin?.email ?? ""} adminRole={admin?.role} unreadMessages={unreadProjectMessages + unreadDirectMessages} unreadNotifications={unreadNotifications} inbox={messageItems} notifications={notifications.map((item) => ({ id: item.id, title: item.subject || "Nowe zapytanie", body: item.message, createdAt: item.createdAt.toISOString(), unread: !item.isRead }))} />
          <main id="workspace" tabIndex={-1} className="admin-workspace studio-workspace"><div className="mx-auto w-full max-w-[1600px]">{children}</div></main>
        </div>
      </div>
    </ToastProvider>
  );
}
