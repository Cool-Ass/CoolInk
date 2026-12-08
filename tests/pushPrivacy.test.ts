import { expect, it } from "vitest";
import { privatePushPayload } from "../lib/pushPrivacy";
it("keeps private names and message contents off lock screens", () => {
  const payload = privatePushPayload({ title: "Private name", body: "Medical information", url: "/app/portal", tag: "update" });
  expect(JSON.stringify(payload)).not.toMatch(/Private name|Medical information/);
  expect(payload.url).toBe("/app/portal");
});
it.each(["//evil.test", "/\\evil.test", "https://evil.test", "/\nevil.test"])("rejects unsafe push destination %s", url => {
  expect(privatePushPayload({ title: "", body: "", url }).url).toBe("/app/portal/notifications");
});
