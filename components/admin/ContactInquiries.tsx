"use client";

import { contactEmailHref } from "@/lib/contactEmail";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import NewClientForm from "@/components/admin/NewClientForm";

type Inquiry = {
  id: string;
  subject: string | null;
  message: string;
  name: string;
  email: string;
  createdAt: string;
  clientId?: string;
};

function InquiryCard({ inquiry }: { inquiry: Inquiry }) {
  const router = useRouter();
  const emailHref = contactEmailHref(inquiry.email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function markRead() {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inquiry.id, kind: "notifications" }),
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flow-board-card space-y-3 break-words">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{inquiry.subject || "Zapytanie bez tematu"}</h3>
        <time className="text-xs text-ink-grey" dateTime={inquiry.createdAt}>
          {formatCoolinkDateTime(inquiry.createdAt)}
        </time>
      </div>
      <p className="text-sm">
        {inquiry.name} · <span className="break-all">{inquiry.email}</span>
      </p>
      <p className="whitespace-pre-wrap text-sm text-ink-grey">{inquiry.message}</p>
      <div className="flex flex-wrap gap-2">
        {emailHref && <a className="studio-secondary-link" href={emailHref}>Napisz e-mail</a>}
        {inquiry.clientId ? (
          <Link
            className="studio-secondary-link"
            href={`/admin/clients/${encodeURIComponent(inquiry.clientId)}?view=projects`}
          >
            Projekty klienta
          </Link>
        ) : (
          <NewClientForm initialEmail={inquiry.email} />
        )}
        <button className="studio-secondary-link" disabled={busy} onClick={markRead}>
          {busy ? "Zapisywanie…" : "Oznacz jako przeczytane"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          Nie udało się zmienić statusu. Spróbuj ponownie.
        </p>
      )}
    </article>
  );
}

export default function ContactInquiries({ inquiries }: { inquiries: Inquiry[] }) {
  return (
    <section className="studio-panel space-y-3" aria-labelledby="contact-requests">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold" id="contact-requests">
          Formularz i rejestracje · {inquiries.length} nieprzeczytanych
        </h2>
        <Link href="/admin/messages#contact-history" className="studio-secondary-link">
          Historia zapytań
        </Link>
      </div>
      {!!inquiries.length && (
        <p className="text-xs text-ink-grey">
          Przed przekazaniem danych zweryfikuj tożsamość nadawcy. Kartę klienta dobieramy po adresie e-mail.
        </p>
      )}
      <div className="grid max-h-[50dvh] gap-3 overflow-y-auto lg:grid-cols-2">
        {inquiries.map((inquiry) => (
          <InquiryCard key={inquiry.id} inquiry={inquiry} />
        ))}
      </div>
    </section>
  );
}
