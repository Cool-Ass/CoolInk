"use client";

import Link from "next/link";
import {
  CalendarCheck,
  FileText,
  House,
  MessageCircle,
  User,
  Wallet,
  Heart,
  Gift,
  Plus,
  Images,
  Zap,
  Folder,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import AppModal from "@/components/ui/AppModal";
import ClientHeaderUtilities from "@/components/client/ClientHeaderUtilities";
import ClientLogoutButton from "@/components/client/ClientLogoutButton";
import { FlowSidebar, FlowMenu, FlowSearchButton, FlowAvatar } from "@/components/ui/FlowNavigation";

const groups = [
  {
    label: "TWÓJ TATUAŻ",
    links: [
      { href: "/app/portal", label: "Mój pulpit", icon: House, exact: true },
      { href: "/app/portal/calendar", label: "Nowy tatuaż", icon: Plus },
      { href: "/app/portal/projects", label: "Moje projekty", icon: Folder },
      { href: "/app/portal/visits", label: "Moje wizyty", icon: CalendarCheck },
      { href: "/app/portal/messages", label: "Wiadomości", icon: MessageCircle },
    ],
  },
  {
    label: "TWOJE KONTO",
    links: [
      { href: "/app/portal/payments", label: "Płatności", icon: Wallet },
      { href: "/app/portal/documents", label: "Zgody i dokumenty", icon: FileText },
      { href: "/app/portal/aftercare", label: "Pielęgnacja", icon: Heart },
      { href: "/app/portal/benefits", label: "Moje korzyści", icon: Gift },
      { href: "/app/portal/portfolio", label: "Inspiracje i studio", icon: Images },
      { href: "/app/portal/flash", label: "Flash", icon: Zap },
      { href: "/app/portal/profile", label: "Mój profil", icon: User },
    ],
  },
];
type Props = {
  firstName: string;
  projects: { id: string; title: string }[];
  unreadMessages: number;
  unreadNotifications: number;
  messages: {
    id: string;
    projectId: string;
    project: string;
    body: string;
    createdAt: string;
    unread: boolean;
  }[];
  notifications: {
    id: string;
    title: string;
    body: string;
    href: string | null;
    createdAt: string;
    unread: boolean;
  }[];
  logoUrl?: string;
  children: ReactNode;
};

export default function ClientPortalShell({
  firstName,
  projects,
  unreadMessages,
  unreadNotifications,
  messages,
  notifications,
  logoUrl,
  children,
}: Props) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("coolink:messages-read", refresh);
    return () => window.removeEventListener("coolink:messages-read", refresh);
  }, [router]);

  const [search, setSearch] = useState<string | null>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]')
      ) {
        event.preventDefault();
        setSearch("");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const nav = { client: true, groups, counts: { "/app/portal/messages": unreadMessages } };
  const results =
    search === null
      ? []
      : [
          ...groups.flatMap((group) => group.links),
          ...projects.map((project) => ({
            href: "/app/portal/projects?project=" + encodeURIComponent(project.id),
            label: project.title,
            icon: Folder,
          })),
        ].filter((item) =>
          item.label.toLocaleLowerCase("pl-PL").includes(search.trim().toLocaleLowerCase("pl-PL")),
        );

  return (
    <main className="client-shell flex min-h-screen bg-ink-black text-ink-white">
      <a href="#client-workspace" className="studio-skip-link">
        Przejdź do treści
      </a>
      <FlowSidebar
        {...nav}
        name={firstName}
        caption="Klient studia"
        profile="/app/portal/profile"
        logoUrl={logoUrl}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="studio-topbar">
          <FlowMenu
            {...nav}
            logout={<ClientLogoutButton />}
            mobile={[
              ["/app/portal", "Pulpit"],
              ["/app/portal/calendar", "Nowy"],
              ["/app/portal/projects", "Projekty"],
              ["/app/portal/messages", "Czat"],
            ]}
          />
          <div className="flow-tools">
            <FlowSearchButton onClick={() => setSearch("")} />
            <ClientHeaderUtilities
              messages={messages}
              notifications={notifications}
              unreadMessages={unreadMessages}
              unreadNotifications={unreadNotifications}
            />
            <Link href="/app/portal/profile" aria-label="Mój profil">
              <FlowAvatar name={firstName} />
            </Link>
            <div className="hidden md:block">
              <ClientLogoutButton />
            </div>
          </div>
        </header>
        <div id="client-workspace" tabIndex={-1} className="client-workspace studio-workspace">
          <div className="mx-auto w-full max-w-[1360px]">{children}</div>
        </div>
      </div>
      {search !== null && (
        <AppModal size="sm" title="Szukaj w swoim koncie" onClose={() => setSearch(null)}>
          <label className="flex items-center gap-2">
            <Search size={18} />
            <input
              data-initial-focus
              className="studio-input w-full"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Znajdź moduł lub projekt"
              placeholder="Moduł lub projekt"
            />
          </label>
          <div className="mt-3">
            {results.map((item) => (
              <Link
                className="studio-nav-link"
                key={item.href}
                href={item.href}
                onClick={() => setSearch(null)}
              >
                <item.icon size={18} aria-hidden />
                {item.label}
              </Link>
            ))}
            {!results.length && <p role="status">Brak wyników.</p>}
          </div>
        </AppModal>
      )}
    </main>
  );
}
