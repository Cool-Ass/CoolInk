"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import CompactDisclosure from "@/components/ui/CompactDisclosure";
import AppButton from "@/components/ui/AppButton";
export default function PrivacyRequestExecution({ id, revision, status }: { id: string; revision: string; status: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  if (!["awaiting_execution", "awaiting_retention_execution", "executing", "execution_failed"].includes(status)) return null;
  async function execute(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/privacy-requests/${encodeURIComponent(id)}/execute`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expectedRevision: revision }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error);
      setMessage("Wybrane dane zostały trwale usunięte. Dane objęte retencją zachowano.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Nie potwierdzono wykonania."); }
    finally { setBusy(false); router.refresh(); }
  }
  return <CompactDisclosure defaultOpen title="TRWAŁE USUWANIE DANYCH" summary={status === "execution_failed" ? "Ponów niedokończone usuwanie" : "Tylko właściciel"}>
    <form onSubmit={execute} className="space-y-2 text-xs">
      <p>Usuwane będą wyłącznie dane poza ocenioną retencją. Rozliczenia i podpisane zgody wymagają zachowania wraz z niezbędną identyfikacją. Najpierw zakończ lub anuluj przyszłe wizyty i usuń kopie Google. Profil zostanie zablokowany do końca wykonania; błąd nie będzie oznaczony jako sukces.</p>
      <p>Przycisk od razu trwale usuwa dane z zakresu zapisanego w ocenie. Kopie historyczne wygasają zgodnie z czasem ich przechowywania.</p>
      {status === "executing" && <p>Jeśli usuwanie zostało przerwane, możesz je wznowić po 10 minutach. Serwer zapobiega równoczesnemu wykonaniu.</p>}
      <fieldset disabled={busy} className="space-y-2 disabled:opacity-60">
        <AppButton type="submit" disabled={busy}>{busy ? "USUWANIE…" : ["executing", "execution_failed"].includes(status) ? "PONÓW USUWANIE DANYCH" : "USUŃ ZATWIERDZONE DANE TRWALE"}</AppButton>
      </fieldset>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </form>
  </CompactDisclosure>;
}
