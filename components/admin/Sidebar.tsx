"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarClock, CalendarDays, FolderKanban, FileText, Image as ImageIcon, LayoutDashboard, LibraryBig, Megaphone, MessageSquare, PackageOpen, PanelsTopLeft, Settings, Users, Wallet } from "lucide-react";
import { imageSource } from "@/lib/imageSource";
import { normalizeAdminRole, type AdminRole } from "@/lib/adminPermissions";

export const ADMIN_SECTIONS = [
  {
    label: "STUDIO",
    links: [
      { href: "/admin", label: "Dziś", icon: LayoutDashboard, exact: true },
      { href: "/admin/calendar", label: "Kalendarz", icon: CalendarDays },
      { href: "/admin/services", label: "Usługi i terminy", icon: CalendarClock },
      { href: "/admin/requests", label: "Zgłoszenia", icon: MessageSquare },
      { href: "/admin/projects", label: "Projekty", icon: FolderKanban },
      { href: "/admin/clients", label: "Klienci", icon: Users },
      { href: "/admin/messages", label: "Skrzynka", icon: MessageSquare },
      { href: "/admin/assistant", label: "Asystent AI", icon: MessageSquare },
      { href: "/admin/marketing", label: "Marketing", icon: Megaphone, roles: ["owner", "manager"] },
      { href: "/admin/finance", label: "Finanse", icon: Wallet, roles: ["owner", "manager"] },
      { href: "/admin/vouchers", label: "Vouchery", icon: FileText, roles: ["owner", "manager"] },
    ],
  },
  {
    label: "PUBLIKACJA",
    links: [
      { href: "/admin/pages", label: "Strony i builder", icon: PanelsTopLeft, roles: ["owner", "manager"] },
      { href: "/admin/portfolio", label: "Portfolio / Galeria", icon: ImageIcon, roles: ["owner", "manager"] },
      { href: "/admin/media", label: "Biblioteka mediów", icon: LibraryBig, roles: ["owner", "manager"] },
    ],
  },
  { label: "NARZĘDZIA", links: [{ href: "/admin/aftercare", label: "Opieka po sesji", icon: Users }, { href: "/admin/waitlist", label: "Lista rezerwowa", icon: CalendarClock }, { href: "/admin/statistics", label: "Statystyki", icon: BarChart3, roles: ["owner", "manager"] }, { href: "/admin/inventory", label: "Magazyn", icon: PackageOpen, roles: ["owner", "manager"] }, { href: "/admin/documents", label: "Dokumenty", icon: FileText }, { href: "/admin/announcements", label: "Komunikaty", icon: Megaphone, roles: ["owner", "manager"] }] },
  {
    label: "USTAWIENIA",
    links: [{ href: "/admin/team", label: "Zespół", icon: Users, roles: ["owner"] }, { href: "/admin/settings", label: "Ustawienia ogólne", icon: Settings, roles: ["owner"] }, { href: "/admin/settings?category=security", label: "Ustawienia ogólne", icon: Settings, roles: ["manager", "artist", "receptionist"] }],
  },
] as const;

export function getAdminSections(role: string) {
  const normalized = normalizeAdminRole(role);
  return ADMIN_SECTIONS.map((section) => ({
    ...section,
    links: section.links.filter((link) => !("roles" in link) || (link.roles as readonly AdminRole[]).includes(normalized)),
  })).filter((section) => section.links.length > 0);
}

export default function Sidebar({
  logoUrl = "/images/logo-white.jpg",
  role = "owner",
}: {
  logoUrl?: string;
  role?: string;
}) {
  const pathname = usePathname();
  const logoSource = imageSource(logoUrl);
  const sections = getAdminSections(role);

  return (
    <aside className="studio-sidebar">
      <div className="studio-sidebar-logo gap-2">
        <div className="relative h-8 w-24">
          {logoSource ? <Image src={logoSource} alt="CoolInk" fill className="object-contain" sizes="112px" /> : <span className="flex h-full items-center font-display text-base tracking-[0.08em] text-ink-white">COOLINK</span>}
        </div>
        <span className="shrink-0 rounded-md border border-ink-gold/30 bg-ink-gold/10 px-2 py-1 text-[10px] font-semibold tracking-widest text-ink-gold" aria-label="CoolInk Flow">FLOW</span>
      </div>

      <nav aria-label="Nawigacja studia" className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-4">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-1.5 text-[9px] font-semibold tracking-[0.18em] text-ink-grey/60">
              {section.label}
            </p>
            <div className="flex flex-col gap-1">
              {section.links.map((link) => {
                const Icon = link.icon;
                const active = ("exact" in link && link.exact)
                  ? pathname === link.href
                  : pathname.startsWith(link.href.split("?")[0]);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    data-active={active}
                    aria-current={active ? "page" : undefined}
                    className={`studio-nav-link transition-colors ${active ? "text-ink-gold" : "text-ink-grey hover:text-ink-white"}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />{link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-ink-white/10 px-5 py-3.5">
        <Link
          href="/"
          target="_blank"
          className="text-[10px] tracking-[0.1em] text-ink-grey transition-colors hover:text-ink-gold"
        >
          ↗ ZOBACZ STRONĘ
        </Link>
      </div>
    </aside>
  );
}
