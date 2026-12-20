"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Menu, Search, type LucideIcon } from "lucide-react";
import { imageSource } from "@/lib/imageSource";
import AppDrawer from "./AppDrawer";

type Item = { href: string; label: string; icon: LucideIcon; exact?: boolean };
type Group = { label: string; links: readonly Item[] };
type Options = { groups: readonly Group[]; counts?: Record<string, number>; client?: boolean };

function matches(path: string, item: Item) {
  const base = item.href.split("?")[0];
  return path === base || (!item.exact && path.startsWith(base + "/"));
}

export function FlowAvatar({ name }: { name: string }) {
  const parts = name
    .split("@")[0]
    .split(/[.\s_-]+/)
    .filter(Boolean);
  return (
    <span className="flow-avatar" aria-hidden>
      {parts
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toLocaleUpperCase("pl-PL") || "CI"}
    </span>
  );
}

function Badge({ count = 0 }: { count?: number }) {
  return count > 0 ? <span className="flow-count">{count > 99 ? "99+" : count}</span> : null;
}

function Navigation({ groups, counts, client, close }: Options & { close?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flow-navigation" aria-label={client ? "Strefa klienta" : "Nawigacja studia"}>
      {groups.map((group) => (
        <div key={group.label}>
          <p className="flow-kicker">{group.label}</p>
          {group.links.map((item) => {
            const active = matches(path, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className="studio-nav-link"
                data-active={active}
                aria-current={active ? "page" : undefined}
              >
                <item.icon aria-hidden size={19} />
                {item.label}
                <Badge count={counts?.[item.href]} />
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function FlowSidebar({
  name,
  caption,
  logoUrl,
  profile,
  ...options
}: Options & {
  name: string;
  caption: string;
  logoUrl?: string;
  profile: string;
}) {
  const [failed, setFailed] = useState(false);
  const logo = imageSource(logoUrl) ?? "/images/logo-white.jpg";
  return (
    <aside className="studio-sidebar">
      <Link
        href="/"
        target={options.client ? undefined : "_blank"}
        aria-label="CoolInk Tattoo Studio"
        className="studio-sidebar-logo"
      >
        {failed ? (
          <strong>CoolInk</strong>
        ) : (
          <Image
            src={logo}
            alt="CoolInk"
            width={108}
            height={40}
            priority
            className="h-10 w-[108px] object-contain"
            onError={() => setFailed(true)}
          />
        )}
        <span>
          FLOW<small>{options.client ? "Portal klienta" : "Studio"}</small>
        </span>
      </Link>
      <Navigation {...options} />
      <div className="flow-profile">
        <Link href={profile} className="flex min-w-0 flex-1 items-center gap-2">
          <FlowAvatar name={name} />
          <span className="min-w-0">
            <b className="block truncate">{name}</b>
            <small>{caption}</small>
          </span>
        </Link>
        <Link href="/" target="_blank" aria-label="Zobacz stronę" title="Zobacz stronę">
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </aside>
  );
}

export function FlowSearchButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="flow-search"
      onClick={onClick}
      aria-label="Szukaj w systemie"
      title="Szukaj (Ctrl+K)"
    >
      <Search size={17} aria-hidden />
      <span className="hidden lg:inline">Szukaj</span>
      <kbd className="hidden lg:inline">Ctrl K</kbd>
    </button>
  );
}

export function FlowMenu({
  mobile,
  logout,
  ...options
}: Options & { mobile: [string, string][]; logout: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const links = options.groups.flatMap((group) => group.links);
  const current = links.find((item) => matches(path, item));
  const home = links[0];
  const toggle = {
    type: "button",
    "aria-expanded": open,
    "aria-haspopup": "dialog",
    onClick: () => setOpen(!open),
  } as const;

  return (
    <>
      <div className="flow-crumb">
        <button
          {...toggle}
          className="md:hidden"
          aria-label={options.client ? "Otwórz nawigację klienta" : "Otwórz nawigację administratora"}
        >
          <Menu size={19} />
        </button>
        <Link href={home.href} className="hidden md:inline">
          {options.client ? "Moje konto" : "Studio"}
        </Link>
        <span className="hidden md:inline">/</span>
        <b className="truncate">{current?.label ?? "CoolInk Flow"}</b>
      </div>
      <nav
        className="flow-dock md:hidden"
        aria-label={options.client ? "Główna nawigacja klienta" : "Główna nawigacja studia"}
      >
        {mobile.map(([href, label]) => {
          const item = links.find((item) => item.href === href);
          return (
            item && (
              <Link key={href} href={href} aria-current={current === item ? "page" : undefined}>
                <item.icon aria-hidden size={20} />
                {label}
                <Badge count={options.counts?.[href]} />
              </Link>
            )
          );
        })}
        <button
          {...toggle}
          aria-label="WIĘCEJ"
          data-current={current && !mobile.some(([href]) => href === current.href)}
        >
          <Menu size={20} />
          Więcej
        </button>
      </nav>
      {open && (
        <AppDrawer title={options.client ? "Moje konto" : "Studio"} onClose={() => setOpen(false)}>
          <Navigation {...options} close={() => setOpen(false)} />
          <div className="flow-mobile-actions">
            <Link href="/">Zobacz stronę ↗</Link>
            {logout}
          </div>
        </AppDrawer>
      )}
    </>
  );
}
