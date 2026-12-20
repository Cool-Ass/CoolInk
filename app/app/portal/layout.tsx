import type { Metadata } from "next";
import { messageRecipient, visibleMessages } from "@/lib/messageVisibility";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentClient } from "@/lib/clientAuth";
import ClientPortalShell from "@/components/client/ClientPortalShell";
import { getSiteContent } from "@/lib/content";
import { visibleNotificationType } from "@/lib/announcementRules";

export const metadata: Metadata = {
  title: "CoolInk Flow — strefa klienta",
  appleWebApp: { capable: true, title: "CoolInk Flow", statusBarStyle: "black-translucent" },
};

export default async function ClientPortalLayout({ children }: { children: React.ReactNode }) {
  const current = await getCurrentClient();
  if (!current) redirect("/app");
  const visible = visibleMessages(messageRecipient("client", current.id));
  const [client, unreadNotifications, unreadProjectMessages, unreadDirectMessages, notifications, messages, directMessages, content] = await Promise.all([
    prisma.client.findUniqueOrThrow({ where: { id: current.id }, select: { firstName: true, projects: { where: { clientArchivedAt: null }, select: { id: true, title: true }, orderBy: { updatedAt: "desc" } } } }),
    prisma.clientNotification.count({ where: { clientId: current.id, readAt: null, type: visibleNotificationType } }),
    prisma.projectMessage.count({ where: { ...visible, project: { clientId: current.id }, author: "admin", readAt: null } }),
    prisma.directMessage.count({ where: { ...visible, clientId: current.id, author: "admin", readAt: null } }),
    prisma.clientNotification.findMany({ where: { clientId: current.id, type: visibleNotificationType }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, title: true, body: true, href: true, createdAt: true, readAt: true } }),
    prisma.projectMessage.findMany({ where: { ...visible, project: { clientId: current.id }, author: "admin" }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, body: true, createdAt: true, readAt: true, project: { select: { id: true, title: true } } } }),
    prisma.directMessage.findMany({ where: { ...visible, clientId: current.id, author: "admin" }, orderBy: { createdAt: "desc" }, take: 100 }),
    getSiteContent(),
  ]);
  const conversations = Array.from(new Map([...messages].reverse().map((item) => [item.project.id, item])).values());
  const latestDirect = directMessages[0];
  const messageItems = [...conversations.map((item) => ({ id: item.id, projectId: item.project.id, project: item.project.title, body: item.body, createdAt: item.createdAt.toISOString(), unread: !item.readAt })), ...(latestDirect ? [{ id: `direct:${latestDirect.id}`, projectId: "studio", project: "CoolInk Tattoo Studio", body: latestDirect.body, createdAt: latestDirect.createdAt.toISOString(), unread: !latestDirect.readAt }] : [])].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 8);
  return <ClientPortalShell projects={client.projects} firstName={client.firstName} unreadMessages={unreadProjectMessages + unreadDirectMessages} unreadNotifications={unreadNotifications} messages={messageItems} notifications={notifications.map((item) => ({ id: item.id, title: item.title, body: item.body, href: item.href, createdAt: item.createdAt.toISOString(), unread: !item.readAt }))} logoUrl={content.brand.logoUrl}>{children}</ClientPortalShell>;
}
