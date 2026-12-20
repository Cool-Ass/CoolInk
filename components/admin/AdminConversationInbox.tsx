"use client";
import { FlowAvatar } from "@/components/ui/FlowNavigation";

import { useMemo, useState } from "react";
import ProjectChat from "@/components/projects/ProjectChat";
import EmptyState from "@/components/ui/EmptyState";
import type { MessageTemplate } from "@/lib/messageTemplates";

type Message = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  attachment: { id: string; caption: string | null; url?: string } | null;
};
type Conversation = {
  id: string;
  title: string;
  kind: string;
  clientId: string;
  clientName: string;
  projectId?: string;
  apiPath?: string;
  messages: Message[];
};

export default function AdminConversationInbox({
  conversations,
  templates,
}: {
  conversations: Conversation[];
  templates: MessageTemplate[];
}) {
  const [selectedId, setSelectedId] = useState(
    conversations.find((item) =>
      item.messages.some((message) => message.author === "client" && !message.readAt),
    )?.id ??
      conversations[0]?.id ??
      "",
  );
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      conversations.filter((item) =>
        `${item.clientName} ${item.title} ${item.messages.at(-1)?.body ?? ""}`
          .toLocaleLowerCase("pl-PL")
          .includes(query.trim().toLocaleLowerCase("pl-PL")),
      ),
    [conversations, query],
  );
  const selected = conversations.find((item) => item.id === selectedId) ?? filtered[0] ?? conversations[0];
  if (!conversations.length)
    return (
      <EmptyState
        title="Nie ma jeszcze rozmów"
        description="Rozmowa pojawi się po pierwszej wiadomości klienta lub studia."
      />
    );
  return (
    <div className="flow-chat">
      <aside className="border-b border-ink-white/10 md:border-b-0 md:border-r">
        <div className="p-3">
          <label className="text-[9px] tracking-[.12em] text-ink-grey">
            SZUKAJ
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Klient lub projekt"
              className="mt-1.5 w-full border border-ink-white/15 bg-ink-black px-3 py-2 text-xs text-ink-white"
            />
          </label>
        </div>
        <div className="max-h-56 overflow-y-auto md:max-h-[660px]">
          {filtered.map((conversation) => {
            const last = conversation.messages.at(-1);
            const unread = conversation.messages.some(
              (message) => message.author === "client" && !message.readAt,
            );
            return (
              <button
                key={conversation.id}
                type="button"
                aria-pressed={selected?.id === conversation.id}
                onClick={() => setSelectedId(conversation.id)}
                className={`w-full border-t border-ink-white/[.07] px-3 py-2.5 text-left ${selected?.id === conversation.id ? "border-l-2 border-l-ink-gold bg-ink-gold/10" : "border-l-2 border-l-transparent hover:bg-ink-white/5"}`}
              >
                <FlowAvatar name={conversation.clientName} />
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-semibold text-ink-white">{conversation.clientName}</p>
                  {unread && (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-ink-gold"
                      aria-label="Nieprzeczytana wiadomość"
                    />
                  )}
                </div>
                <p className="mt-1 text-[10px] text-ink-gold">{conversation.title}</p>
                <p className="mt-1 line-clamp-1 text-[11px] text-ink-grey">
                  {last?.body || (last?.attachment ? "Załączone zdjęcie" : "Brak wiadomości")}
                </p>
              </button>
            );
          })}
          {!filtered.length && <p className="p-4 text-xs text-ink-grey">Brak pasujących rozmów.</p>}
        </div>
      </aside>
      {selected && (
        <section className="min-w-0 p-2.5 sm:p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-[9px] text-ink-gold">
                {selected.kind === "direct"
                  ? "WIADOMOŚĆ OGÓLNA"
                  : selected.kind === "consultation"
                    ? "KONSULTACJA"
                    : "PROJEKT"}
              </p>
              <h2 className="truncate font-display text-xl">
                {selected.clientName} · {selected.title}
              </h2>
            </div>
            <a
              href={`/admin/clients/${selected.clientId}?view=messages`}
              className="border border-ink-white/15 px-3 py-2 text-[10px] text-ink-grey hover:border-ink-gold hover:text-ink-gold"
            >
              KARTA KLIENTA
            </a>
          </div>
          <ProjectChat
            key={selected.id}
            projectId={selected.projectId}
            apiPath={selected.apiPath}
            role="admin"
            initial={selected.messages}
            templates={templates}
            autoFocus
            title={selected.kind === "direct" ? "Wiadomość ogólna" : "Czat"}
            subtitle={selected.kind === "direct" ? "BEZ PRZYPISANIA DO PROJEKTU" : "PRYWATNA ROZMOWA"}
            allowAttachments
          />
        </section>
      )}
    </div>
  );
}
