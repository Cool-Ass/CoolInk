import { NextResponse } from "next/server";
import { CLIENT_ACCESS_COOKIE, CLIENT_REFRESH_COOKIE, getClientAccessToken, supabaseAuth } from "@/lib/clientAuth";
import { revokeClientSession } from "@/lib/clientSession";
import { isSameOrigin } from "@/lib/requestSecurity";
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const token = await getClientAccessToken();
  if (token) {
    try {
      const verified = await supabaseAuth("/user", { headers: { Authorization: `Bearer ${token}` } });
      if (verified.ok) {
        const user = await verified.json() as { id: string };
        // Block replay immediately in the app, even while the access JWT remains valid.
        await revokeClientSession(token, user.id);
      } else if (verified.status !== 401 && verified.status !== 403) {
        throw new Error("Authentication provider unavailable");
      }
      const loggedOut = await supabaseAuth("/logout?scope=local", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!loggedOut.ok && loggedOut.status !== 401 && loggedOut.status !== 403) throw new Error("Session revocation unavailable");
    } catch {
      return NextResponse.json({ error: "Nie udało się zakończyć sesji. Spróbuj ponownie." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  }
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(CLIENT_ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(CLIENT_REFRESH_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
