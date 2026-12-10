export function privatePushPayload(payload: { title: string; body: string; url: string; tag?: string }) {
  const url = payload.url.startsWith("/") && !payload.url.startsWith("//") && !/[\\\u0000-\u001f]/.test(payload.url)
    ? payload.url : "/app/portal/notifications";
  return { title: "CoolInk Tattoo Studio", body: "Masz nową aktualizację. Otwórz aplikację, aby zobaczyć szczegóły.", url, ...(payload.tag ? { tag: payload.tag } : {}) };
}
