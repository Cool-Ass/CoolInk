import { describe, expect, it } from "vitest";
import { matchesRequest, requestFilter } from "@/lib/requestFilters";

const project = {
  status: "in_progress",
  depositStatus: "paid",
  depositAmount: 300,
  depositAssignedAppointmentId: "session",
  appointments: [],
};

describe("request inbox", () => {
  it("does not lose an outstanding session on a project already in progress", () => {
    const p = { ...project, appointments: [{ status: "requested", depositStatus: "awaiting" }] };
    expect(matchesRequest(p, "proposal")).toBe(true);
    expect(matchesRequest(p, "deposit")).toBe(true);
    expect(matchesRequest(p, "new")).toBe(false);
  });
  it("keeps contact messages separate and rejects unknown filters", () => {
    expect(matchesRequest({ ...project, status: "inquiry" }, "new")).toBe(true);
    expect(matchesRequest(project, "contact")).toBe(false);
    expect(requestFilter(["new", "contact"])).toBe("all");
    expect(requestFilter("__proto__")).toBe("all");
  });
  it("only flags a legacy payment if not assigned and ignores cancelled sessions", () => {
    expect(
      matchesRequest(
        { ...project, appointments: [{ status: "cancelled", depositStatus: "awaiting" }] },
        "deposit",
      ),
    ).toBe(false);
    expect(matchesRequest({ ...project, depositAssignedAppointmentId: null }, "deposit")).toBe(true);
  });
});
