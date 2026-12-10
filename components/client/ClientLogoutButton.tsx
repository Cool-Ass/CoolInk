"use client";
import { useState } from "react";
export default function ClientLogoutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/client/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("logout");
      window.location.assign("/app");
    } catch { setError("Nie udało się wylogować. Spróbuj ponownie."); setBusy(false); }
  }
  return <div><button type="button" disabled={busy} onClick={logout} className="text-xs tracking-[0.1em] text-ink-grey hover:text-ink-white">{busy ? "WYLOGOWYWANIE…" : "WYLOGUJ"}</button>{error && <p role="alert" className="text-xs text-red-400">{error}</p>}</div>;
}
