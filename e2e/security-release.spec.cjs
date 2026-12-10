const { test, expect } = require("@playwright/test");
const { PrismaClient } = require("@prisma/client");
const { randomUUID, createHash } = require("node:crypto");
const bcrypt = require("bcryptjs");
const { loadDryRunEnvironment, requireTestProject, requireTestDatabase } = require("../scripts/dryRunTestEnv.cjs");
const env = loadDryRunEnvironment();
const authUrl = requireTestProject(env);
const prisma = new PrismaClient({ datasources: { db: { url: requireTestDatabase(env) } } });
const origin = "http://127.0.0.1:3120";
const headers = { origin, "sec-fetch-site": "same-origin" };
const password = `Release!${randomUUID()}Aa1`;
async function browserSession(browser, contexts, storageState) {
  const context = await browser.newContext({ storageState });
  contexts.push(context);
  const page = await context.newPage();
  await page.goto(`${origin}/app`);
  // Chromium accepts Secure cookies on trustworthy loopback HTTP. Standalone
  // APIRequestContext does not; use real browser fetch without weakening cookies.
  const call = async (method, path, options = {}) => {
    const status = await page.evaluate(async ({ method, path, data }) => {
      const response = await fetch(path, { method, headers: data === undefined ? undefined : { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });
      return response.status;
    }, { method, path, data: options.data });
    return { status: () => status };
  };
  return { get: (path, options) => call("GET", path, options), post: (path, options) => call("POST", path, options), patch: (path, options) => call("PATCH", path, options), storageState: () => context.storageState() };
}
async function storageAccess(state, objectName) {
  const token = state.cookies.find(cookie => cookie.name === "coolink_client_access").value;
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  return prisma.$transaction(async tx => {
    await tx.$executeRawUnsafe("SAVEPOINT storage_probe");
    await tx.$executeRaw`INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('project-inspirations', ${objectName}, ${claims.sub})`;
    await tx.$executeRaw`SELECT set_config('request.jwt.claims', ${JSON.stringify({ sub: claims.sub, session_id: claims.session_id, role: "authenticated" })}, true)`;
    await tx.$executeRawUnsafe("SET LOCAL ROLE authenticated");
    // Exercise the real Storage SELECT policy. The public schema intentionally
    // has no USAGE grant, so clients cannot invoke its helper directly by RPC.
    const result = await tx.$queryRaw`SELECT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'project-inspirations' AND name = ${objectName}) AS allowed`;
    // Roll back the metadata-only probe, including role/claim settings. No
    // object bytes were uploaded and no Storage deletion guard is bypassed.
    await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT storage_probe");
    return result[0].allowed;
  });
}
test.afterAll(async () => { await prisma.$disconnect(); });

test("owner blocking, logout replay and direct reviewed erasure", async ({ browser }) => {
  const email = `release-${randomUUID()}@example.com`;
  const admin = await prisma.adminUser.create({ data: { email: `owner-${email}`, name: "Release owner", role: "owner", passwordHash: await bcrypt.hash(password, 12) } });
  const contexts = [];
  const owner = await browserSession(browser, contexts);
  const request = await browserSession(browser, contexts);
  let client, privacy, objectName;
  try {
    expect((await owner.post("/api/admin/login", { data: { email: admin.email, password } })).status()).toBe(200);
    const ownerReplay = await browserSession(browser, contexts, await owner.storageState());
    // Registration rate limiting is exercised by account.spec and HTTP smoke.
    // Provision this independent session-replay fixture through local Auth.
    const registered = await fetch(`${authUrl}/auth/v1/signup`, { method: "POST", headers: { apikey: env.DRY_RUN_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email, password, data: { first_name: "Release", last_name: "Fixture" } }) });
    expect(registered.ok).toBe(true);
    await prisma.$executeRawUnsafe("UPDATE auth.users SET email_confirmed_at = now() WHERE email = $1", email);
    expect((await request.post("/api/client/auth/login", { headers, data: { email, password } })).status()).toBe(200);
    client = await prisma.client.findUniqueOrThrow({ where: { email } });
    objectName = `${client.supabaseUserId}/release-${randomUUID()}.webp`;
    expect((await request.get("/api/client/messages")).status()).toBe(200);
    const activeState = await request.storageState();
    expect(await storageAccess(activeState, objectName)).toBe(true);
    expect((await owner.patch(`/api/admin/clients/${client.id}/access`, { data: { blocked: true, expectedBlocked: false } })).status()).toBe(200);
    expect((await request.get("/api/client/messages")).status()).toBe(401);
    expect(await storageAccess(activeState, objectName)).toBe(false);
    expect((await request.post("/api/client/auth/login", { headers, data: { email, password } })).status()).toBe(403);
    expect((await owner.patch(`/api/admin/clients/${client.id}/access`, { data: { blocked: false, expectedBlocked: false } })).status()).toBe(409);
    expect((await owner.patch(`/api/admin/clients/${client.id}/access`, { data: { blocked: false, expectedBlocked: true } })).status()).toBe(200);
    expect((await request.post("/api/client/auth/login", { headers, data: { email, password } })).status()).toBe(200);
    const saved = await request.storageState();
    const replay = await browserSession(browser, contexts, saved);
    expect((await request.post("/api/client/auth/logout", { headers })).status()).toBe(200);
    expect((await replay.get("/api/client/messages")).status()).toBe(401);
    expect(await storageAccess(saved, objectName)).toBe(false);
    const refresh = saved.cookies.find(cookie => cookie.name === "coolink_client_refresh").value;
    const refreshed = await fetch(`${authUrl}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: env.DRY_RUN_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: refresh }) });
    expect(refreshed.ok).toBe(false);

    // A CRM-only disposable profile exercises irreversible erasure without provider secrets.
    const erased = await prisma.client.create({ data: { email: `erase-${email}`, firstName: "Erase", lastName: "Fixture" } });
    privacy = await prisma.accountDeletionRequest.create({ data: { clientId: erased.id, status: "awaiting_execution", note: JSON.stringify({ version: 1, decision: "approve", identityConfirmed: true, reason: "Isolated test request", response: "Approved isolated erasure", retainedScopes: [], retainUntil: null, reviewerId: admin.id, reviewedAt: new Date().toISOString() }) } });
    const revision = createHash("sha256").update(JSON.stringify([privacy.status, privacy.note, null])).digest("hex");
    expect((await owner.post(`/api/admin/privacy-requests/${privacy.id}/execute`, { data: { expectedRevision: "0".repeat(64) } })).status()).toBe(409);
    expect((await owner.post(`/api/admin/privacy-requests/${privacy.id}/execute`, { data: { expectedRevision: revision } })).status()).toBe(200);
    const result = await prisma.client.findUniqueOrThrow({ where: { id: erased.id } });
    expect(result.email).toBe(`erased-${erased.id}@privacy.invalid`);
    expect((await prisma.accountDeletionRequest.findUniqueOrThrow({ where: { id: privacy.id } })).status).toBe("completed");
    expect((await owner.post("/api/admin/logout")).status()).toBe(200);
    expect((await ownerReplay.get("/api/admin/mfa")).status()).toBe(401);
  } finally {
    for (const context of contexts) await context.close();
    if (privacy) await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT set_config('coolink.privacy_execution', ${privacy.id}, true)`;
      await tx.client.delete({ where: { id: privacy.clientId } });
      await tx.siteSetting.deleteMany({ where: { key: `internal.privacyExecution:${privacy.id}` } });
    });
    if (client) await prisma.client.delete({ where: { id: client.id } });
    await prisma.$executeRawUnsafe("DELETE FROM auth.users WHERE email = $1", email);
    await prisma.contactMessage.deleteMany({ where: { email } });
    await prisma.adminAuditLog.deleteMany({ where: { adminUserId: admin.id } });
    await prisma.adminUser.delete({ where: { id: admin.id } });
  }
});

test("enforced CSP preserves login page scripts and hydration", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => { window.__cspViolations = []; document.addEventListener("securitypolicyviolation", event => window.__cspViolations.push(event.effectiveDirective)); });
  const response = await page.goto("/admin/login");
  expect(response.headers()["content-security-policy"]).toContain("'strict-dynamic'");
  expect(response.headers()["content-security-policy-report-only"]).toBeUndefined();
  await page.getByLabel("EMAIL", { exact: true }).fill("invalid@example.com");
  await page.getByLabel("HASŁO", { exact: true }).fill("Invalid!123456");
  await page.getByRole("button", { name: "ZALOGUJ SIĘ", exact: true }).click();
  await expect(page.getByText("Nieprawidłowy e-mail lub hasło.", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});
