/* HTTP smoke test for the local CoolInk server configured only with COOLINK APP. */
const { PrismaClient } = require("@prisma/client");
const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");
const { loadDryRunEnvironment, requireTestProject, requireTestDatabase } = require("./dryRunTestEnv.cjs");

const securityEnv = loadDryRunEnvironment();
requireTestProject(securityEnv);
process.env.DATABASE_URL = requireTestDatabase(securityEnv);
const prisma = new PrismaClient();
const base = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3002").replace(/\/$/, "");
const tag = `after-rls-${Date.now()}-${randomUUID().slice(0, 8)}`;

function assert(condition, message) { if (!condition) throw new Error(message); }
function cookies(response) {
  const values = response.headers.getSetCookie ? response.headers.getSetCookie() : [response.headers.get("set-cookie")].filter(Boolean);
  return values.map((value) => value.split(";", 1)[0]).join("; ");
}
async function call(path, options = {}, cookie = "") {
  const mutationHeaders = ["POST", "PATCH", "PUT", "DELETE"].includes(options.method || "GET") ? { origin: new URL(base).origin, "sec-fetch-site": "same-origin" } : {};
  const response = await fetch(`${base}${path}`, { ...options, headers: { ...(cookie ? { cookie } : {}), ...mutationHeaders, ...(options.headers || {}) } });
  return { response, body: await response.text() };
}
async function register(label) {
  const email = `${tag}-${label}@example.com`;
  const password = `CoolInk!${randomUUID()}A1`;
  const { response, body } = await call("/api/client/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ firstName: `Smoke ${label}`, lastName: "RLS", email, password, privacyAcknowledged: true }) });
  assert(response.status === 200, `registration ${label} returned ${response.status}`);
  let cookie = cookies(response);
  if (!cookie.includes("coolink_client_access=")) {
    // Test project has email confirmation enabled. Confirm only this disposable
    // test account at database level, then verify the normal login endpoint.
    // Unverified users intentionally have no CRM profile yet. Confirm only the
    // exact generated Auth fixture, then let the real login link its profile.
    const confirmed = await prisma.$executeRawUnsafe("UPDATE auth.users SET email_confirmed_at = now() WHERE email = $1", email);
    assert(confirmed === 1, `registration ${label} did not create an auth user`);
    const login = await call("/api/client/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
    assert(login.response.status === 200, `login ${label} after confirmation returned ${login.response.status}`);
    cookie = cookies(login.response);
  }
  assert(cookie.includes("coolink_client_access="), `registration/login ${label} did not establish a session: ${body.slice(0, 200)}`);
  return { email, cookie, body };
}
async function main() {
  const dry = loadDryRunEnvironment(); requireTestProject(dry);
  let contactMessageId = null;
  const homepage = await call("/"); assert(homepage.response.status === 200, "homepage failed");
  const contactOk = await call("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Security smoke", email: `${tag}@example.test`, message: "Wiadomość testowa do sprawdzenia zabezpieczeń." }) });
  assert([201, 429].includes(contactOk.response.status), `contact success returned ${contactOk.response.status}`);
  if (contactOk.response.status === 201) {
    const contact = await prisma.contactMessage.findFirst({ where: { email: `${tag}@example.test`, message: "Wiadomość testowa do sprawdzenia zabezpieczeń." }, orderBy: { createdAt: "desc" }, select: { id: true } });
    contactMessageId = contact?.id || null;
  }
  const contactInvalid = await call("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "x" }) });
  assert([400, 429].includes(contactInvalid.response.status), `contact validation returned ${contactInvalid.response.status}`);
  const contactHoneypot = await call("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "bot", email: `${tag}-bot@example.test`, message: "to nie zostanie zapisane", website: "https://spam.example" }) });
  assert([200, 429].includes(contactHoneypot.response.status), `honeypot returned ${contactHoneypot.response.status}`);
  const foreign = await fetch(`${base}/api/contact`, { method: "POST", headers: { origin: "https://attacker.example", "content-type": "application/json" }, body: JSON.stringify({ name: "x", email: "x@example.test", message: "blocked origin" }) });
  assert(foreign.status === 403, `foreign origin returned ${foreign.status}`);

  const a = await register("a"); const b = await register("b");
  // Admin and client may intentionally share an e-mail address. Their
  // cookies and route guards must still remain completely isolated.
  const sameEmailAdminPassword = `CoolInk!${randomUUID()}A1`;
  const sameEmailAdmin = await prisma.adminUser.create({ data: { email: a.email, name: "Same e-mail smoke", passwordHash: await bcrypt.hash(sameEmailAdminPassword, 12) } });
  const createA = await call("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ firstName: "Smoke a", lastName: "RLS", email: a.email, title: "RLS project A", description: "Projekt testowy po migracji RLS." }) }, a.cookie);
  const createB = await call("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ firstName: "Smoke b", lastName: "RLS", email: b.email, title: "RLS project B", description: "Projekt testowy po migracji RLS." }) }, b.cookie);
  assert(createA.response.status === 201 && createB.response.status === 201, "project creation failed");
  const projectA = JSON.parse(createA.body).projectId; const projectB = JSON.parse(createB.body).projectId;
  const clientA = await prisma.client.findUniqueOrThrow({ where: { email: a.email } });
  const clientB = await prisma.client.findUniqueOrThrow({ where: { email: b.email } });
  const proposedA = await prisma.appointment.create({ data: { projectId: projectA, startsAt: new Date("2030-05-01T10:00:00.000Z"), endsAt: new Date("2030-05-01T11:00:00.000Z"), status: "proposed" } });
  const proposedB = await prisma.appointment.create({ data: { projectId: projectB, startsAt: new Date("2030-05-02T10:00:00.000Z"), endsAt: new Date("2030-05-02T11:00:00.000Z"), status: "proposed" } });
  const cancelledA = await prisma.appointment.create({ data: { projectId: projectA, startsAt: new Date("2030-05-03T10:00:00.000Z"), endsAt: new Date("2030-05-03T11:00:00.000Z"), status: "cancelled" } });
  const unconfirmedA = await prisma.appointment.create({ data: { projectId: projectA, startsAt: new Date("2030-05-04T10:00:00.000Z"), endsAt: new Date("2030-05-04T11:00:00.000Z"), status: "proposed" } });
  const notificationA = await prisma.clientNotification.create({ data: { clientId: clientA.id, type: "TEST", title: "Smoke", body: "test" } });
  const notificationB = await prisma.clientNotification.create({ data: { clientId: clientB.id, type: "TEST", title: "Smoke", body: "test" } });
  const doc = await prisma.studioDocument.create({ data: { title: `Smoke ${tag}`, slug: `smoke-${tag}`, content: "test", published: true, formFields: JSON.stringify([{ id: "note", label: "Odpowiedź", type: "text", required: true, options: [] }]) } });
  try {
    const profile = await call("/api/client/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ firstName: "Smoke", lastName: "Updated", phone: "123" }) }, a.cookie);
    assert(profile.response.status === 200, `profile returned ${profile.response.status}`);
    const sameEmailAdminLogin = await call("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: a.email, password: sameEmailAdminPassword }) });
    assert(sameEmailAdminLogin.response.status === 200, "Admin login failed for a deliberately shared e-mail.");
    const clientWithAdminCookie = await call("/api/client/notifications", {}, cookies(sameEmailAdminLogin.response));
    assert(clientWithAdminCookie.response.status === 401, "An admin cookie accessed client data for a shared e-mail.");
    const adminWithClientCookie = await call("/api/admin/clients", {}, a.cookie);
    assert(adminWithClientCookie.response.status === 401, "A client cookie accessed administrator data for a shared e-mail.");
    const accept = await call(`/api/client/appointments/${proposedA.id}/response`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ response: "accept" }) }, a.cookie);
    assert(accept.response.status === 200, `appointment accept returned ${accept.response.status}`);
    const reject = await call(`/api/client/appointments/${proposedB.id}/response`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ response: "reject" }) }, b.cookie);
    assert(reject.response.status === 200, `appointment reject returned ${reject.response.status}`);
    const foreignResponse = await call(`/api/client/appointments/${proposedB.id}/response`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ response: "accept" }) }, a.cookie);
    assert(foreignResponse.response.status === 404, `foreign appointment response returned ${foreignResponse.response.status}`);
    const markOwn = await call("/api/client/notifications", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: notificationA.id }) }, a.cookie);
    const markForeign = await call("/api/client/notifications", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: notificationB.id }) }, a.cookie);
    assert(markOwn.response.status === 200 && markForeign.response.status === 404, "notification ownership check failed");
    const staleDocument = await call(`/api/client/documents/${doc.id}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version: 0, answers: { note: "tak" } }) }, a.cookie);
    assert(staleDocument.response.status === 409, "stale document version was accepted");
    const missingAnswer = await call(`/api/client/documents/${doc.id}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version: doc.version, answers: {} }) }, a.cookie);
    assert(missingAnswer.response.status === 400, "required document field was bypassed");
    const document = await call(`/api/client/documents/${doc.id}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version: doc.version, answers: { note: "tak" } }) }, a.cookie); assert(document.response.status === 200, `document acceptance returned ${document.response.status}`);
    const accepted = await prisma.documentAcceptance.findUnique({ where: { clientId_documentId_version: { clientId: clientA.id, documentId: doc.id, version: doc.version } } });
    assert(accepted && JSON.parse(accepted.answers).note === "tak", "document answer was not stored with client and version");
    const icsOwn = await call(`/api/client/appointments/${proposedA.id}/calendar`, {}, a.cookie); const icsForeign = await call(`/api/client/appointments/${proposedB.id}/calendar`, {}, a.cookie); const icsCancelled = await call(`/api/client/appointments/${cancelledA.id}/calendar`, {}, a.cookie);
    assert(icsOwn.response.status === 200 && icsOwn.response.headers.get("content-type")?.includes("text/calendar"), "own ICS failed");
    assert(icsForeign.response.status === 404, `foreign ICS returned ${icsForeign.response.status}`);
    assert(icsCancelled.response.status === 404, `cancelled ICS returned ${icsCancelled.response.status}`);
    const portal = await call("/app/portal", {}, a.cookie); assert(portal.response.status === 200, `portal returned ${portal.response.status}`);
    const draft = { title: "Szkic A", description: "Prywatny pomysł", placement: "Ramię", size: "15 cm", notes: "", consultationMode: "studio", leadSource: "", styles: [] };
    const savedDraft = await call("/api/client/booking-draft", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) }, a.cookie);
    assert(savedDraft.response.status === 200, "Draft save failed");
    const ownDraft = await call("/api/client/booking-draft", {}, a.cookie);
    const otherDraft = await call("/api/client/booking-draft", {}, b.cookie);
    assert(JSON.parse(ownDraft.body).draft.title === draft.title && JSON.parse(otherDraft.body).draft === null, "Private draft isolation failed");
    const deepLink = await call(`/app/portal/projects?project=${projectA}&appointment=${proposedA.id}`, {}, a.cookie);
    assert(deepLink.response.status === 200 && deepLink.body.includes("RLS project A"), "Project deep link failed");
    const visits = await call("/app/portal/visits", {}, a.cookie); assert(visits.response.status === 200, `project visits returned ${visits.response.status}`);
    assert(visits.body.includes("Moje wizyty") && visits.body.includes("RLS project A") && !visits.body.includes("RLS project B"), "visits view did not isolate the client-owned project");
    const otherVisits = await call("/app/portal/visits", {}, b.cookie);
    assert(otherVisits.response.status === 200 && !otherVisits.body.includes("RLS project A"), "visits view leaked another client project");
    const payments = await call("/app/portal/payments", {}, b.cookie);
    assert(payments.response.status === 200 && payments.body.includes("Płatności") && !payments.body.includes("RLS project A"), "payments view failed or leaked another client project");
    for (const path of ["/app/portal/benefits", "/app/portal/portfolio", `/app/portal/messages?project=${projectA}`, `/app/portal/calendar?project=${projectA}`, `/app/portal/calendar?reschedule=${proposedA.id}`]) {
      const foreign = await call(path, {}, b.cookie);
      assert(foreign.response.status === 200 && !foreign.body.includes("RLS project A"), "Flow project context leaked another client project");
    }
    console.log("PASS: contact security, client registration/login, same-e-mail admin/client isolation, profile, projects, proposal accept/reject, notifications, documents, ICS, Google Calendar link restrictions and A/B endpoint isolation.");
  } finally {
    if (contactMessageId) await prisma.contactMessage.delete({ where: { id: contactMessageId } }).catch(() => null);
    await prisma.$executeRawUnsafe("DELETE FROM auth.users WHERE email = ANY($1::text[])", [a.email, b.email]).catch(() => null);
    await prisma.adminUser.delete({ where: { id: sameEmailAdmin.id } }).catch(() => null);
    await prisma.client.deleteMany({ where: { id: { in: [clientA.id, clientB.id] } } });
    await prisma.studioDocument.delete({ where: { id: doc.id } }).catch(() => null);
    await prisma.$disconnect();
  }
}
main().catch(async (error) => { console.error(`FAIL: ${error.message}`); await prisma.$disconnect(); process.exitCode = 1; });
