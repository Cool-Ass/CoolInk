/* HTTP smoke test of the protected admin workflow on the test project only. */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");
const { isDeepStrictEqual } = require("node:util");
const { loadDryRunEnvironment, requireTestProject, requireTestDatabase } = require("./dryRunTestEnv.cjs");

const securityEnv = loadDryRunEnvironment();
requireTestProject(securityEnv);
process.env.DATABASE_URL = requireTestDatabase(securityEnv);
const prisma = new PrismaClient();
const base = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3120").replace(/\/$/, "");
const tag = `admin-smoke-${Date.now()}-${randomUUID().slice(0, 8)}`;
const assert = (value, message) => { if (!value) throw new Error(message); };
const cookieOf = (response) => (response.headers.getSetCookie ? response.headers.getSetCookie() : [response.headers.get("set-cookie")].filter(Boolean)).map((value) => value.split(";", 1)[0]).join("; ");

async function call(path, options = {}, cookie = "") {
  const mutationHeaders = ["POST", "PATCH", "PUT", "DELETE"].includes(options.method || "GET") ? { origin: new URL(base).origin, "sec-fetch-site": "same-origin" } : {};
  const response = await fetch(`${base}${path}`, { ...options, headers: { ...(cookie ? { cookie } : {}), ...mutationHeaders, ...(options.headers || {}) } });
  return { response, body: await response.text() };
}

async function main() {
  requireTestProject(loadDryRunEnvironment());
  const email = `${tag}@example.test`;
  const password = `CoolInk!${randomUUID()}A1`;
  const [admin, client] = await Promise.all([
    prisma.adminUser.create({ data: { email, name: "Smoke Admin", passwordHash: await bcrypt.hash(password, 12) } }),
    prisma.client.create({ data: { firstName: "Admin", lastName: "Smoke", email: `client-${email}` } }),
  ]);
  const project = await prisma.tattooProject.create({ data: { clientId: client.id, title: "Admin smoke", description: "Workflow test." } });
  let availableSlotId = null;
  try {
    const login = await call("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
    assert(login.response.status === 200, `admin login returned ${login.response.status}`);
    const cookie = cookieOf(login.response);
    assert(cookie.includes("coolink_admin_session="), "admin login did not establish a session");

    const newClientEmail = `calendar-${email}`;
    try {
      const booking = await call("/api/admin/appointments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        newClient: { firstName: "Calendar", lastName: "Smoke", email: newClientEmail },
        projectTitle: "Direct calendar booking", projectDescription: "No published slot required",
        startsAt: "2035-07-10T10:00:00.000Z", endsAt: "2035-07-10T11:00:00.000Z",
      }) }, cookie);
      assert(booking.response.status === 201, `direct booking returned ${booking.response.status}`);
      const createdClient = await prisma.client.findUnique({ where: { email: newClientEmail } });
      assert(createdClient, "inline client was not created");
      const conflict = await call("/api/admin/appointments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        clientId: client.id, projectTitle: "Conflict", startsAt: "2035-07-10T10:00:00.000Z", endsAt: "2035-07-10T11:00:00.000Z",
      }) }, cookie);
      assert(conflict.response.status === 409, "direct booking allowed a collision");
    } finally {
      await prisma.client.deleteMany({ where: { email: newClientEmail } });
    }

    const layout = { order: ["actions", "today"], hidden: ["upcoming"], collapsed: ["today"] };
    const layoutSave = await call("/api/admin/section-layout", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope: "dashboard", layout, adminId: "foreign" }) }, cookie);
    assert(layoutSave.response.status === 200, "section layout save failed");
    const savedLayout = await prisma.siteSetting.findUnique({ where: { key: `admin_layout:${admin.id}:dashboard` } });
    assert(savedLayout && isDeepStrictEqual(JSON.parse(savedLayout.value), layout), "section layout was not persisted for session owner");
    await prisma.siteSetting.delete({ where: { key: savedLayout.key } });

    const formFields = JSON.stringify([{ id: "question", label: "Czy rozumiesz zasady?", type: "single", required: true, options: ["Tak", "Nie"] }]);
    const createdDocument = await call("/api/admin/documents", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: tag, content: "<p>Test formularza</p>", category: "other", formFields, published: false }) }, cookie);
    assert(createdDocument.response.status === 201, "document form creation failed");
    const formDocument = JSON.parse(createdDocument.body).document;
    try {
      const revision = await prisma.studioDocumentVersion.findUnique({ where: { documentId_version: { documentId: formDocument.id, version: 1 } } });
      assert(revision.formFields === formFields, "document revision lost form fields");
      await prisma.documentAcceptance.create({ data: { clientId: client.id, documentId: formDocument.id, version: 1, answers: JSON.stringify({ question: "Tak" }) } });
      const answers = await call(`/api/admin/documents/${formDocument.id}/responses`, {}, cookie);
      assert(answers.response.status === 200 && JSON.parse(answers.body).responses[0].answers.question === "Tak", "document answers unavailable to admin");
    } finally { await prisma.studioDocument.delete({ where: { id: formDocument.id } }); }

    for (const path of ["/admin", "/admin/clients", `/admin/clients/${client.id}`, "/admin/calendar", "/admin/documents", "/admin/statistics", "/admin/settings", "/admin/requests", "/admin/services", "/admin/projects", "/admin/finance", "/admin/team", "/admin/aftercare", "/admin/waitlist", "/admin/marketing", "/admin/vouchers", "/admin/inventory"]) {
      const page = await call(path, {}, cookie);
      assert(page.response.status === 200, `${path} returned ${page.response.status}`);
    }

    const stickerData = await require("sharp")({ create: { width: 8, height: 8, channels: 4, background: { r: 201, g: 154, b: 74, alpha: 0.5 } } }).png().toBuffer();
    const stickerForm = new FormData();
    stickerForm.set("file", new File([stickerData], "smoke-sticker.png", { type: "image/png" }));
    const stickerUpload = await call("/api/chat-stickers", { method: "POST", body: stickerForm }, cookie);
    assert(stickerUpload.response.status === 201, `sticker upload returned ${stickerUpload.response.status}`);
    const sticker = JSON.parse(stickerUpload.body).sticker;
    try {
      assert(sticker.url.startsWith("data:image/webp;base64,"), "sticker was not safely re-encoded");
      const library = await call("/api/chat-stickers", {}, cookie);
      assert(library.response.status === 200 && JSON.parse(library.body).stickers.some((item) => item.id === sticker.id), "sticker library lost uploaded image");
    } finally { await prisma.siteSetting.deleteMany({ where: { key: sticker.id } }); }

    const rejectedProjectDeposit = await call(`/api/admin/projects/${project.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ depositStatus: "paid", depositAmount: 150, depositPaymentMethod: "BLIK" }) }, cookie);
    assert(rejectedProjectDeposit.response.status === 400, "project endpoint must reject visit deposit fields");
    assert((await prisma.tattooProject.findUniqueOrThrow({ where: { id: project.id } })).depositAmount === null, "rejected project deposit mutated history");
    const settings = await call(`/api/admin/projects/${project.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "scheduled", internalNotes: "Prywatna notatka testowa", estimatedPrice: 600, finalPrice: 750 }) }, cookie);
    assert(settings.response.status === 200, `project edit returned ${settings.response.status}`);

    const message = await call(`/api/admin/projects/${project.id}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: "Prywatna wiadomość testowa 🙂" }) }, cookie);
    assert(message.response.status === 201, `admin message returned ${message.response.status}`);
    const unreadClientMessage = await prisma.projectMessage.create({ data: { projectId: project.id, author: "client", body: "Nieprzeczytana odpowiedź klienta" } });
    const history = await call(`/api/admin/projects/${project.id}/messages`, {}, cookie);
    assert(history.response.status === 200 && JSON.parse(history.body).messages.some((item) => item.body === "Prywatna wiadomość testowa 🙂"), "admin message history is unavailable");
    assert(!(await prisma.projectMessage.findUniqueOrThrow({ where: { id: unreadClientMessage.id } })).readAt, "GET message history mutated read state.");
    const foreignReadAck = await call(`/api/admin/projects/${project.id}/messages`, { method: "PATCH", headers: { origin: "https://attacker.example" } }, cookie);
    assert(foreignReadAck.response.status === 403, `foreign message acknowledgement returned ${foreignReadAck.response.status}`);
    const readAck = await call(`/api/admin/projects/${project.id}/messages`, { method: "PATCH" }, cookie);
    assert(readAck.response.status === 200 && (await prisma.projectMessage.findUniqueOrThrow({ where: { id: unreadClientMessage.id } })).readAt, "Admin message acknowledgement failed.");
    const messageNotification = await prisma.clientNotification.count({ where: { clientId: client.id, projectId: project.id, type: "NEW_STUDIO_MESSAGE" } });
    assert(messageNotification === 1, `message notification duplicated or missing (${messageNotification})`);
    const hidden = await call(`/api/admin/projects/${project.id}/messages?messageId=${unreadClientMessage.id}`, { method: "DELETE" }, cookie);
    assert(hidden.response.status === 200, "Message hide failed");
    const retainedMessage = await prisma.projectMessage.findUniqueOrThrow({ where: { id: unreadClientMessage.id } });
    assert(retainedMessage.body === "Nieprzeczytana odpowiedź klienta" && retainedMessage.hiddenFor.length === 1, "Hide erased history or failed to record recipient");
    assert(retainedMessage.hiddenFor[0].startsWith("admin:"), "Hide affected client visibility");
    const afterHide = await call(`/api/admin/projects/${project.id}/messages`, {}, cookie);
    assert(!JSON.parse(afterHide.body).messages.some(item => item.id === unreadClientMessage.id), "Hidden message returned to admin history");
    const repeatHide = await call(`/api/admin/projects/${project.id}/messages?messageId=${unreadClientMessage.id}`, { method: "DELETE" }, cookie);
    assert(repeatHide.response.status === 200, "Repeated hide is not idempotent");

    const availableSlot = await prisma.availableSlot.create({ data: { startsAt: new Date("2034-01-10T09:00:00.000Z"), endsAt: new Date("2034-01-10T13:00:00.000Z"), title: "Admin smoke", isPublic: true } });
    availableSlotId = availableSlot.id;
    const proposal = await call(`/api/admin/projects/${project.id}/proposed-appointment`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ startsAt: "2034-01-10T10:00:00.000Z", endsAt: "2034-01-10T11:00:00.000Z", note: "Propozycja testowa" }) }, cookie);
    assert(proposal.response.status === 201, `proposal returned ${proposal.response.status}`);
    const proposed = JSON.parse(proposal.body).appointment;
    const proposalEvents = await prisma.projectActivity.count({ where: { projectId: project.id, type: "appointment_proposed" } });
    assert(proposalEvents === 1, `proposal activity duplicated (${proposalEvents})`);

    const edited = await call(`/api/admin/appointments/${proposed.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ startsAt: "2034-01-10T10:30:00.000Z", endsAt: "2034-01-10T12:00:00.000Z", status: "confirmed", price: 750, notes: "Zmieniona długość, cena i notatka" }) }, cookie);
    assert(edited.response.status === 200, `appointment edit returned ${edited.response.status}`);
    const visitBeforeDeposit = await prisma.appointment.findUniqueOrThrow({ where: { id: proposed.id } });
    const visitDeposit = await call(`/api/admin/appointments/${proposed.id}/deposit`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "paid", amount: 150, paymentMethod: "BLIK", expectedUpdatedAt: visitBeforeDeposit.updatedAt.toISOString() }) }, cookie);
    assert(visitDeposit.response.status === 200, `visit deposit returned ${visitDeposit.response.status}`);
    const paidVisit = await prisma.appointment.findUniqueOrThrow({ where: { id: proposed.id } });
    assert(paidVisit.depositStatus === "paid" && paidVisit.depositAmount === 150 && paidVisit.depositPaidAt, "visit deposit was not persisted");

    const extra = await call("/api/admin/appointments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ projectId: project.id, startsAt: "2034-01-12T10:00:00.000Z", endsAt: "2034-01-12T11:00:00.000Z", price: 500 }) }, cookie);
    assert(extra.response.status === 201, `second session returned ${extra.response.status}`);
    const extraAppointment = JSON.parse(extra.body).appointment;
    assert((await prisma.appointment.findUniqueOrThrow({ where: { id: extraAppointment.id } })).depositStatus === "not_required", "another session inherited the deposit");
    const completed = await call(`/api/admin/appointments/${extraAppointment.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "completed" }) }, cookie);
    assert(completed.response.status === 200, `completed returned ${completed.response.status}`);

    const noShow = await prisma.appointment.create({ data: { projectId: project.id, startsAt: new Date("2034-01-14T10:00:00.000Z"), endsAt: new Date("2034-01-14T11:00:00.000Z"), status: "confirmed" } });
    const noShowResult = await call(`/api/admin/appointments/${noShow.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "no_show" }) }, cookie);
    assert(noShowResult.response.status === 200, `no-show returned ${noShowResult.response.status}`);

    const cancelled = await prisma.appointment.create({ data: { projectId: project.id, startsAt: new Date("2034-01-16T10:00:00.000Z"), endsAt: new Date("2034-01-16T11:00:00.000Z"), status: "confirmed" } });
    // Calendar Hub cancels through the normal status workflow — it must not
    // delete the appointment record used by client/project history.
    const cancelResult = await call(`/api/admin/appointments/${cancelled.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "cancelled" }) }, cookie);
    assert(cancelResult.response.status === 200, `cancel returned ${cancelResult.response.status}`);
    const cancelledHistory = await prisma.appointment.findUnique({ where: { id: cancelled.id } });
    assert(cancelledHistory?.status === "cancelled", "cancelled appointment was not preserved in history");
    const cancellationNotification = await prisma.clientNotification.count({ where: { appointmentId: cancelled.id, type: "APPOINTMENT_CANCELLED" } });
    assert(cancellationNotification === 1, `cancellation notification duplicated or missing (${cancellationNotification})`);

    const activities = await prisma.projectActivity.groupBy({ by: ["type"], where: { projectId: project.id }, _count: { _all: true } });
    const count = (type) => activities.find((item) => item.type === type)?._count._all || 0;
    assert(count("appointment_proposed") === 1, "proposal activity is not exactly one");
    assert(count("appointment_cancelled") === 1, "cancellation activity is not exactly one");
    assert(count("appointment_updated") >= 3, "expected appointment update activities were not recorded");
    const retainedMessages = await prisma.projectMessage.count({ where: { projectId: project.id } });
    const deleted = await call(`/api/admin/projects/${project.id}`, { method: "DELETE" }, cookie);
    assert(deleted.response.status === 409, `unsafe project deletion returned ${deleted.response.status}`);
    assert(await prisma.tattooProject.findUnique({ where: { id: project.id } }), "project history was lost");
    assert(retainedMessages > 0 && await prisma.projectMessage.count({ where: { projectId: project.id } }) === retainedMessages, "project message history was lost");
    const deletionRequest = await call(`/api/admin/clients/${client.id}`, { method: "DELETE" }, cookie);
    assert(deletionRequest.response.status === 202, "client deletion did not create a review request");
    assert(await prisma.client.findUnique({ where: { id: client.id } }), "client was destructively removed");
    assert(await prisma.accountDeletionRequest.findUnique({ where: { clientId: client.id } }), "retention review request was not stored");
    console.log("PASS: admin login, dashboard/pages, private project messages, retained project history, deletion review, pricing/deposit/note, proposal, multi-session, edit, completed, no-show, cancel, and activity-log cardinality.");
  } finally {
    if (availableSlotId) await prisma.availableSlot.delete({ where: { id: availableSlotId } }).catch(() => null);
    await prisma.adminUser.delete({ where: { id: admin.id } }).catch(() => null);
    await prisma.client.delete({ where: { id: client.id } }).catch(() => null);
    await prisma.$disconnect();
  }
}

main().catch(async (error) => { console.error(`FAIL: ${error.message}`); await prisma.$disconnect(); process.exitCode = 1; });
