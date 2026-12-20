"use client";

import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  FolderKanban,
  FileText,
  Image as ImageIcon,
  House,
  Inbox,
  Bot,
  HeartPulse,
  Ticket,
  UserRoundCog,
  Clock3,
  Radio,
  LibraryBig,
  Megaphone,
  MessageSquare,
  PackageOpen,
  PanelsTopLeft,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { FlowSidebar } from "@/components/ui/FlowNavigation";
import { ADMIN_ROLE_LABEL, normalizeAdminRole, type AdminRole } from "@/lib/adminPermissions";

export const ADMIN_SECTIONS = [
  {
    label: "OPERACJE",
    links: [
      { href: "/admin", label: "Dzisiaj", icon: House, exact: true },
      { href: "/admin/calendar", label: "Kalendarz", icon: CalendarDays },
      { href: "/admin/requests", label: "Zgłoszenia", icon: Inbox },
      { href: "/admin/projects", label: "Projekty", icon: FolderKanban },
      { href: "/admin/clients", label: "Klienci", icon: Users },
      { href: "/admin/messages", label: "Wiadomości", icon: MessageSquare },
    ],
  },
  {
    label: "STUDIO",
    links: [
      { href: "/admin/finance", label: "Finanse", icon: Wallet, roles: ["owner", "manager"] },
      { href: "/admin/team", label: "Zespół", icon: UserRoundCog, roles: ["owner"] },
      { href: "/admin/marketing", label: "Marketing", icon: Megaphone, roles: ["owner", "manager"] },
      {
        href: "/admin/portfolio",
        label: "Portfolio i galeria",
        icon: ImageIcon,
        roles: ["owner", "manager"],
      },
      { href: "/admin/services", label: "Usługi i terminy", icon: CalendarClock },
      { href: "/admin/documents", label: "Dokumenty", icon: FileText },
      { href: "/admin/statistics", label: "Statystyki", icon: BarChart3, roles: ["owner", "manager"] },
      { href: "/admin/settings", label: "Ustawienia", icon: Settings, roles: ["owner"] },
      {
        href: "/admin/settings?category=security",
        label: "Ustawienia",
        icon: Settings,
        roles: ["manager", "artist", "receptionist"],
      },
    ],
  },
  {
    label: "NARZĘDZIA",
    links: [
      { href: "/admin/assistant", label: "Asystent AI", icon: Bot },
      { href: "/admin/waitlist", label: "Lista rezerwowa", icon: Clock3 },
      { href: "/admin/aftercare", label: "Opieka po sesji", icon: HeartPulse },
      { href: "/admin/vouchers", label: "Vouchery", icon: Ticket, roles: ["owner", "manager"] },
      { href: "/admin/inventory", label: "Magazyn", icon: PackageOpen, roles: ["owner", "manager"] },
    ],
  },
  {
    label: "PUBLIKACJA",
    links: [
      { href: "/admin/pages", label: "Strony i builder", icon: PanelsTopLeft, roles: ["owner", "manager"] },
      { href: "/admin/media", label: "Biblioteka mediów", icon: LibraryBig, roles: ["owner", "manager"] },
      { href: "/admin/announcements", label: "Komunikaty", icon: Radio, roles: ["owner", "manager"] },
    ],
  },
] as const;

export function getAdminSections(role: string) {
  const normalized = normalizeAdminRole(role);
  return ADMIN_SECTIONS.map((section) => ({
    ...section,
    links: section.links.filter(
      (link) => !("roles" in link) || (link.roles as readonly AdminRole[]).includes(normalized),
    ),
  })).filter((section) => section.links.length > 0);
}

export default function Sidebar({
  logoUrl,
  role = "owner",
  name,
  requests,
  messages,
}: {
  logoUrl?: string;
  role?: string;
  name: string;
  requests: number;
  messages: number;
}) {
  return (
    <FlowSidebar
      groups={getAdminSections(role)}
      logoUrl={logoUrl}
      name={name}
      caption={ADMIN_ROLE_LABEL[normalizeAdminRole(role)]}
      profile="/admin/settings?category=security"
      counts={{ "/admin/requests": requests, "/admin/messages": messages }}
    />
  );
}
