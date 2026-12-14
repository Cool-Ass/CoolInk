"use client";

import Link from "next/link";
import Image from "next/image";
import { CalendarCheck, FileText, Home, Menu, MessageCircle, User, Wallet, Heart, Gift, Plus, Images } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import AppModal from "@/components/ui/AppModal";
import ClientHeaderUtilities from "@/components/client/ClientHeaderUtilities";
import ClientLogoutButton from "@/components/client/ClientLogoutButton";
import { imageSource } from "@/lib/imageSource";

const links = [
  { href: "/app/portal", label: "Start", icon: Home, exact: true },
  { href: "/app/portal/projects", label: "Tatuaże", icon: FileText, exact: false },
  { href: "/app/portal/visits", label: "Wizyty", icon: CalendarCheck, exact: false },
  { href: "/app/portal/messages", label: "Wiadomości", icon: MessageCircle, exact: false },
  { href: "/app/portal/calendar", label: "Nowy tatuaż", icon: Plus, exact: false },
  { href: "/app/portal/payments", label: "Płatności", icon: Wallet, exact: false },
  { href: "/app/portal/documents", label: "Dokumenty", icon: FileText, exact: false },
  { href: "/app/portal/aftercare", label: "Pielęgnacja", icon: Heart, exact: false },
  { href: "/app/portal/benefits", label: "Moje korzyści", icon: Gift, exact: false },
  { href: "/app/portal/profile", label: "Profil", icon: User, exact: false },
  { href: "/app/portal/portfolio", label: "Portfolio", icon: Images, exact: false },
  { href: "/app/portal/flash", label: "Flash", icon: FileText, exact: false },
] as const;
const primaryLinks = links.slice(0, 4);
const secondaryLinks = links.slice(4);

type Props = {
  firstName: string;
  unreadMessages: number;
  unreadNotifications: number;
  messages: { id: string; projectId: string; project: string; body: string; createdAt: string; unread: boolean }[];
  notifications: { id: string; title: string; body: string; href: string | null; createdAt: string; unread: boolean }[];
  logoUrl?: string;
  children: ReactNode;
};

export default function ClientPortalShell({ firstName, unreadMessages, unreadNotifications, messages, notifications, logoUrl, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("coolink:messages-read", refresh);
    return () => window.removeEventListener("coolink:messages-read", refresh);
  }, [router]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const active = (href: string, exact?: boolean) => exact ? pathname === href : pathname.startsWith(href);
  const logoSource = imageSource(logoUrl) ?? "/images/logo-white.jpg";
  const logo = logoFailed ? <span className="font-display text-base tracking-[.08em] text-ink-white">COOLINK</span> : <Image src={logoSource} alt="CoolInk Tattoo Studio" width={112} height={34} priority onError={() => setLogoFailed(true)} className="h-full w-full object-contain object-left" />;

  return <main className="client-shell flex min-h-screen bg-ink-black text-ink-white">
    <a href="#client-workspace" className="studio-skip-link">Przejdź do treści</a>
    <aside className="studio-sidebar">
      <Link href="/" aria-label="CoolInk Tattoo Studio" className="studio-sidebar-logo"><span className="h-8 w-24">{logo}</span><span className="ml-2 shrink-0 rounded-md border border-ink-gold/30 bg-ink-gold/10 px-2 py-1 text-[10px] font-semibold tracking-widest text-ink-gold">FLOW</span></Link>
      <div className="px-5 pb-2 pt-4"><p className="text-[9px] font-semibold tracking-[.18em] text-ink-grey/60">TWOJE KONTO</p><p className="mt-1 truncate text-sm text-ink-white">{firstName}</p></div>
      <nav aria-label="Strefa klienta" className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-2"><Link href="/app/portal/calendar" className="studio-primary-link mb-2"><Plus className="h-4 w-4" aria-hidden />Wybierz termin</Link>
        {links.map(({ href, label, icon: Icon, exact }) => { const isActive = active(href, exact); return <Link key={href} href={href} data-active={isActive} aria-current={isActive ? "page" : undefined} className={`studio-nav-link ${isActive ? "text-ink-gold" : "text-ink-grey hover:text-ink-white"}`}><Icon className="h-3.5 w-3.5 shrink-0" />{label}{label === "Wiadomości" && unreadMessages > 0 && <span className="ml-auto rounded-full bg-ink-gold px-1.5 text-[9px] text-ink-black">{unreadMessages}</span>}</Link>; })}
      </nav>
      <div className="border-t border-ink-white/10 px-5 py-3.5"><Link href="/" className="text-[10px] tracking-[.1em] text-ink-grey hover:text-ink-gold">↗ ZOBACZ STRONĘ</Link></div>
    </aside>

    <div className="flex min-w-0 flex-1 flex-col">
      <header className="studio-topbar">
        <div className="flex min-w-0 items-center gap-3"><Link href="/" aria-label="CoolInk Tattoo Studio" className="h-8 w-24 shrink-0 md:hidden">{logo}</Link><span className="text-[10px] font-semibold tracking-widest text-ink-gold md:hidden">FLOW</span><p className="hidden truncate text-xs tracking-[.04em] text-ink-grey md:block">CoolInk Flow · <span className="text-ink-white">{firstName}</span></p></div>
        <div className="flex items-center gap-2"><ClientHeaderUtilities key={`${unreadMessages}:${unreadNotifications}:${messages[0]?.id}:${notifications[0]?.id}`} messages={messages} notifications={notifications} unreadMessages={unreadMessages} unreadNotifications={unreadNotifications} /><span className="hidden border border-ink-white/20 px-4 py-2.5 sm:block"><ClientLogoutButton /></span></div>
      </header>
      <div id="client-workspace" tabIndex={-1} className="client-workspace studio-workspace"><div className="mx-auto w-full max-w-[1280px]">{children}</div></div>
    </div>

    <nav aria-label="Główna nawigacja klienta" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink-white/15 bg-ink-charcoal/95 px-1 pb-[max(.45rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-12px_36px_rgba(0,0,0,.35)] backdrop-blur-xl md:hidden">
      {primaryLinks.map(({ href, label, icon: Icon, exact }) => <Link key={href} href={href} aria-current={active(href, exact) ? "page" : undefined} onClick={() => setMoreOpen(false)} className={`relative flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[9px] ${active(href, exact) ? "text-ink-gold" : "text-ink-grey"}`}><Icon className="h-4 w-4" />{label.toLocaleUpperCase("pl-PL")}{label === "Wiadomości" && unreadMessages > 0 && <span className="absolute right-2 top-0 rounded-full bg-ink-gold px-1.5 text-[9px] text-ink-black">{unreadMessages}</span>}</Link>)}
      <button type="button" onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen} aria-haspopup="dialog" className="flex min-h-12 flex-col items-center justify-center gap-1 px-1 text-[9px] text-ink-grey"><Menu className="h-4 w-4" />WIĘCEJ</button>
    </nav>
    {moreOpen && <AppModal title="Więcej na Twoim koncie" size="sm" onClose={() => setMoreOpen(false)}><div className="grid grid-cols-2 gap-2">{secondaryLinks.map(({ href, label, icon: Icon, exact }) => <Link key={href} href={href} onClick={() => setMoreOpen(false)} className={`flex min-h-12 items-center justify-center gap-2 border text-[10px] ${active(href, exact) ? "border-ink-gold text-ink-gold" : "border-ink-white/15 text-ink-grey"}`}><Icon className="h-4 w-4" />{label.toLocaleUpperCase("pl-PL")}</Link>)}</div><div className="mt-2 flex justify-center border border-ink-white/15 py-3 sm:hidden"><ClientLogoutButton /></div></AppModal>}
  </main>;
}
