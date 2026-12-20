import { describe, expect, it } from "vitest";
import { getAdminSections } from "@/components/admin/Sidebar";
import { ADMIN_ROLES } from "@/lib/adminPermissions";

describe("Flow workspace navigation", () => {
  it.each(ADMIN_ROLES)("keeps daily tools first and role gates intact for %s", (role) => {
    const groups = getAdminSections(role);
    expect(groups[0].links.map((item) => item.href)).toEqual([
      "/admin",
      "/admin/calendar",
      "/admin/requests",
      "/admin/projects",
      "/admin/clients",
      "/admin/messages",
    ]);
    const links = groups.flatMap((group) => group.links.map((item) => item.href));
    expect(new Set(links).size).toBe(links.length);
    expect(links).toEqual(
      expect.arrayContaining([
        "/admin/services",
        "/admin/documents",
        "/admin/aftercare",
        "/admin/assistant",
        "/admin/waitlist",
        role === "owner" ? "/admin/settings" : "/admin/settings?category=security",
      ]),
    );
    expect(links.includes("/admin/team")).toBe(role === "owner");
    for (const page of [
      "finance",
      "inventory",
      "marketing",
      "statistics",
      "vouchers",
      "media",
      "pages",
      "portfolio",
      "announcements",
    ]) {
      expect(links.some((link) => link === "/admin/" + page)).toBe(["owner", "manager"].includes(role));
    }
  });
});
