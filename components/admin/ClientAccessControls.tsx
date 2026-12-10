"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ClientAccessControls({ clientId, blocked }: { clientId: string; blocked: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function changeAccess() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/clients/${encodeURIComponent(clientId)}/access`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ blocked: !blocked, expectedBlocked: blocked }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(result.blocked ? "Konto zablokowane. Dane pozostają zachowane." : "Blokada właściciela została zdjęta.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Nie udało się zmienić dostępu."); }
    finally { setBusy(false); }
  }
  async function openDeletion() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/clients/${encodeURIComponent(clientId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Nie udało się otworzyć usuwania danych.");
      router.push("/admin/clients#privacy-requests"); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Spróbuj ponownie."); setBusy(false); }
  }
  return <section aria-label="Dostęp do konta klienta" className="space-y-3 rounded-xl border border-red-400/25 p-4">
    <p className="text-sm">{blocked ? "Konto zablokowane przez właściciela" : "Zarządzanie dostępem — właściciel"}</p>
    <div className="flex flex-wrap gap-3"><button disabled={busy} onClick={changeAccess} className="studio-secondary-link">{blocked ? "ODBLOKUJ KONTO" : "ZABLOKUJ KONTO"}</button><button disabled={busy} onClick={openDeletion} className="studio-secondary-link">PRZEJDŹ DO USUWANIA DANYCH</button></div>
    {message && <p role="status" className="text-xs">{message}</p>}
  </section>;
}
