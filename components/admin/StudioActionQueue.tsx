"use client";
import ContinuationReminder from "@/components/admin/ContinuationReminder";
import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Inbox,
  CalendarCheck,
  MessageCircle,
  Wallet,
  Folder,
} from "lucide-react";
import Link from "next/link";
import { ACTION_GROUPS, splitStudioActions, type ActionGroup } from "@/lib/studioActions";
import { formatCoolinkDateTime } from "@/lib/dateTime";
type Item = {
  key: string;
  group: ActionGroup;
  priority: number;
  title: string;
  detail: string;
  href: string;
  cta: string;
  projectId?: string;
  visitAt?: string | null;
  visitLabel?: string;
  dueAt?: string | null;
  receivedAt?: string | null;
};
const icons = {
  requests: Inbox,
  preparation: CalendarCheck,
  messages: MessageCircle,
  settlements: Wallet,
  continuations: Folder,
  waiting: Clock3,
};
const fmt = (value: string) =>
  formatCoolinkDateTime(value, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function StudioActionQueue({ items }: { items: Item[] }) {
  const [group, setGroup] = useState<ActionGroup | "all" | "overview">("overview");
  const [showWaiting, setShowWaiting] = useState(false);
  const { active, waiting } = splitStudioActions(items);
  const visible = group === "all" ? active : active.filter((item) => item.group === group);
  return (
    <section aria-label="Kolejka działań" className="space-y-4">
      {group === "overview" && active.length > 0 ? (
        <div>
          {ACTION_GROUPS.map(({ id, title }) => {
            const rows = active.filter((row) => row.group === id);
            if (!rows.length) return null;
            const Icon = icons[id];
            const urgent = rows.filter((row) => row.priority === 1).length;
            return (
              <button
                type="button"
                key={id}
                className="flow-row w-full text-left"
                onClick={() => setGroup(id)}
              >
                <span className="flow-tile">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="flow-copy">
                  <b>
                    {title} · {rows.length}
                  </b>
                  <small>
                    {rows[0].cta}
                    {urgent > 0 && " · Pilne: " + urgent}
                  </small>
                </span>
                <span className="flow-link">Otwórz →</span>
              </button>
            );
          })}
          <button type="button" className="flow-link" onClick={() => setGroup("all")}>
            Wszystkie · {active.length} →
          </button>
        </div>
      ) : null}
      {group !== "overview" && (
        <>
          <button type="button" className="flow-link" onClick={() => setGroup("overview")}>
            ← Wróć do podsumowania
          </button>
          <div role="group" aria-label="Kategorie działań" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={group === "all"}
              onClick={() => setGroup("all")}
              className="studio-action-filter"
            >
              Wszystkie · {active.length}
            </button>
            {ACTION_GROUPS.filter((g) => active.some((i) => i.group === g.id) || group === g.id).map((g) => (
              <button
                type="button"
                key={g.id}
                aria-pressed={group === g.id}
                onClick={() => setGroup(g.id)}
                className="studio-action-filter"
              >
                {g.title} · {active.filter((i) => i.group === g.id).length}
              </button>
            ))}
          </div>
          {ACTION_GROUPS.filter((g) => group === "all" || group === g.id).map((g) => {
            const Icon = icons[g.id];
            const rows = visible.filter((i) => i.group === g.id);
            if (!rows.length && group === "all") return null;
            return (
              <section key={g.id} aria-label={g.title}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-white">
                  <span className="flow-tile">
                    <Icon size={17} aria-hidden />
                  </span>
                  {g.title} <span className="ml-1 text-ink-grey">{rows.length}</span>
                </h3>
                <div className="divide-y divide-ink-white/10">
                  {rows.map((item) => (
                    <article key={item.key}>
                      <Link
                        href={item.href}
                        className="block rounded-lg px-2 py-3 transition-colors hover:bg-ink-white/5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-medium text-ink-white">{item.title}</p>
                          {item.priority === 1 && (
                            <span className="shrink-0 rounded bg-red-400/10 px-2 py-1 text-xs text-red-200">
                              Pilne
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-grey">{item.detail}</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                          {item.visitAt && (
                            <time dateTime={item.visitAt} className="text-ink-gold">
                              {item.visitLabel ?? "Wizyta"}: {fmt(item.visitAt)}
                            </time>
                          )}
                          {item.dueAt && (
                            <time dateTime={item.dueAt} className="text-ink-grey">
                              Działanie do: {fmt(item.dueAt)}
                            </time>
                          )}
                          {item.receivedAt && (
                            <time dateTime={item.receivedAt} className="text-ink-grey">
                              {g.id === "messages" ? "Czeka od" : "Zgłoszono"}: {fmt(item.receivedAt)}
                            </time>
                          )}
                        </div>
                        <p className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg bg-ink-gold/10 px-3 text-xs font-semibold text-ink-gold">
                          {item.cta}
                          <ArrowUpRight aria-hidden size={14} />
                        </p>
                      </Link>
                      {item.group === "continuations" && item.projectId && (
                        <ContinuationReminder projectId={item.projectId} />
                      )}
                    </article>
                  ))}
                  {!rows.length && <p className="py-3 text-sm text-ink-grey">{g.empty}</p>}
                </div>
              </section>
            );
          })}
        </>
      )}
      {!active.length && (group === "overview" || group === "all") && (
        <p className="flex items-center gap-2 py-4 text-sm text-ink-grey">
          <CheckCircle2 aria-hidden className="text-emerald-400" size={18} />
          Wszystko załatwione.
        </p>
      )}
      {waiting.length > 0 && (
        <div className="rounded-xl border border-ink-white/10 p-3">
          <button
            type="button"
            aria-expanded={showWaiting}
            onClick={() => setShowWaiting((value) => !value)}
            className="flex min-h-11 w-full items-center gap-2 text-left text-sm"
          >
            <Clock3 aria-hidden size={17} className="shrink-0 text-ink-grey" />
            <span className="flex-1 font-medium">Oczekujące · {waiting.length}</span>
            <span className="text-xs text-ink-grey">{showWaiting ? "Zwiń" : "Pokaż"}</span>
          </button>
          {showWaiting && (
            <ul className="divide-y divide-ink-white/10">
              {waiting.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className="block rounded-lg px-2 py-3 hover:bg-ink-white/5">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-ink-grey">{item.detail}</p>
                    {item.dueAt && (
                      <p className="mt-1 text-xs text-ink-grey">Działanie do: {fmt(item.dueAt)}</p>
                    )}
                    {item.visitAt && (
                      <p className="mt-1 text-xs text-ink-grey">
                        {item.visitLabel ?? "Wizyta"}: {fmt(item.visitAt)}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-ink-gold">{item.cta} →</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
