"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_ROLES, ADMIN_ROLE_LABEL, type AdminRole } from "@/lib/adminPermissions";
import AppModal from "@/components/ui/AppModal";
import ConfirmModal from "@/components/ui/ConfirmModal";

type Member = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  mfaEnabled: boolean;
  updatedAt: string;
};
const scope: Record<AdminRole, string> = {
  owner: "Pełny dostęp, w tym zespół, ustawienia i bezpieczeństwo.",
  manager: "Obsługa klientów, finanse, publikacja i magazyn.",
  artist: "Klienci, projekty, kalendarz, dokumenty i rozmowy.",
  receptionist: "Klienci, projekty, kalendarz, dokumenty i rozmowy.",
};

export default function TeamManager({
  members,
  currentAdminId,
}: {
  members: Member[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Member | null>(null);
  const [role, setRole] = useState<AdminRole>("receptionist");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function save() {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/team/${encodeURIComponent(selected.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, expectedUpdatedAt: selected.updatedAt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Nie udało się zmienić roli.");
      setConfirm(false);
      setSelected(null);
      setSuccess("Rola zapisana. Poprzednie sesje tej osoby zostały zakończone.");
      router.refresh();
    } catch (reason) {
      setConfirm(false);
      setError(reason instanceof Error ? reason.message : "Błąd połączenia. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {success && (
        <p role="status" className="text-sm text-ink-gold">
          {success}
        </p>
      )}
      <section className="grid gap-3 md:grid-cols-2" aria-label="Konta zespołu">
        {members.map((member) => (
          <article key={member.id} className="studio-panel space-y-3">
            <div>
              <h2 className="break-words font-semibold">
                {member.name || member.email}
                {member.id === currentAdminId ? " · Ty" : ""}
              </h2>
              <p className="break-all text-sm text-ink-grey">{member.email}</p>
            </div>
            <p className="text-sm text-ink-gold">
              {ADMIN_ROLE_LABEL[member.role as AdminRole] ?? "Do weryfikacji"}
            </p>
            <p className="text-xs text-ink-grey">MFA: {member.mfaEnabled ? "włączone" : "niewłączone"}</p>
            {member.id !== currentAdminId ? (
              <button
                className="studio-secondary-link"
                onClick={() => {
                  setSelected(member);
                  setRole(
                    ADMIN_ROLES.includes(member.role as AdminRole)
                      ? (member.role as AdminRole)
                      : "receptionist",
                  );
                  setError("");
                  setSuccess("");
                }}
              >
                Zmień rolę
              </button>
            ) : (
              <p className="text-xs text-ink-grey">Własną rolę może zmienić inny właściciel.</p>
            )}
          </article>
        ))}
      </section>
      {selected && (
        <AppModal
          title="Zmień rolę w zespole"
          subtitle={selected.name || selected.email}
          onClose={() => {
            if (!busy) setSelected(null);
          }}
          size="sm"
        >
          <label className="block text-sm">
            Rola
            <select
              aria-label="Rola"
              className="studio-input mt-2"
              value={role}
              disabled={busy}
              onChange={(event) => setRole(event.target.value as AdminRole)}
            >
              {ADMIN_ROLES.map((value) => (
                <option key={value} value={value}>
                  {ADMIN_ROLE_LABEL[value]}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-3 text-sm text-ink-grey">{scope[role]}</p>
          <p className="mt-3 text-xs text-ink-grey">
            Osoba zaloguje się ponownie. Zmiana zostanie zapisana w historii działań.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {error}
            </p>
          )}
          <button
            className="studio-primary-link mt-4"
            disabled={busy || role === selected.role}
            onClick={() => setConfirm(true)}
          >
            Zapisz rolę
          </button>
        </AppModal>
      )}
      {confirm && selected && (
        <ConfirmModal
          message={`Zmienić rolę ${selected.name || selected.email} na „${ADMIN_ROLE_LABEL[role]}” i zakończyć obecne sesje tej osoby?`}
          pending={busy}
          onConfirm={() => void save()}
          onCancel={() => {
            if (!busy) setConfirm(false);
          }}
        />
      )}
    </>
  );
}
