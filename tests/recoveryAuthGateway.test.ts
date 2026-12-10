import { describe, expect, it, vi } from "vitest";
import { recoveryAuthGateway, recoveryAuthTarget } from "../scripts/recoveryAuthGateway";
describe("offline restored Auth routing", () => {
  it("only routes the exact password, identity and local logout operations", () => {
    expect(recoveryAuthTarget("POST", "/auth/v1/token?grant_type=password")).toBe("/token?grant_type=password");
    expect(recoveryAuthTarget("GET", "/auth/v1/user")).toBe("/user");
    expect(recoveryAuthTarget("POST", "/auth/v1/logout?scope=local")).toBe("/logout?scope=local");
    for (const path of ["/auth/v1/logout", "/auth/v1/logout?scope=global", "/auth/v1/logout?scope=others", "/auth/v1/logout?scope=local&redirect=external"]) expect(recoveryAuthTarget("POST", path)).toBeNull();
    expect(recoveryAuthTarget("GET", "/auth/v1/logout?scope=local")).toBeNull();
    for (const path of ["https://example.invalid/auth/v1/user", "//example.invalid/auth/v1/user", "/auth/v1/user?redirect=external", "/auth/v1/admin/users", "/auth/v1/token?grant_type=refresh_token", "/auth/v1/../admin/users", undefined]) expect(recoveryAuthTarget("GET", path)).toBeNull();
    expect(recoveryAuthTarget("DELETE", "/auth/v1/user")).toBeNull();
    expect(recoveryAuthTarget("GET", "/auth/v1/token?grant_type=password")).toBeNull();
  });
  it("refuses starting any service outside a disposable Actions runner", async () => {
    vi.stubEnv("GITHUB_ACTIONS", "false");
    try { await expect(recoveryAuthGateway()).rejects.toThrow("Disposable runner required"); } finally { vi.unstubAllEnvs(); }
  });
});
