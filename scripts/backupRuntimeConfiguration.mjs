import { constants, createDecipheriv, createHash, generateKeyPairSync, privateDecrypt } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const endpoint = "https://www.coolinktattoo.pl/api/cron/config-escrow";
// Stable OIDC audience above; these are the explicitly trusted public aliases.
const productionHosts = new Set(["coolinktattoo.studio", "www.coolinktattoo.pl"]);
let captureStage = "guard";
const allowed = new Set(["SESSION_SECRET", "MFA_ENCRYPTION_KEY", "PRIVATE_MEDIA_SIGNING_KEY", "GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEYS", "GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY", "GOOGLE_CALENDAR_CLIENT_ID", "GOOGLE_CALENDAR_CLIENT_SECRET", "GOOGLE_CALENDAR_REDIRECT_URI", "VAPID_PRIVATE_KEY", "NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_SUBJECT"]);

export function verifyConfigurationEnvelope(envelope, privateKey, expectedRun, verifyValues = () => {}) {
  const context = envelope?.context;
  if (!context || context.version !== 1 || context.purpose !== "coolink-runtime-key-recovery" || context.run !== expectedRun || envelope.algorithm !== "RSA-OAEP-SHA256+A256GCM") throw new Error("Invalid configuration archive");
  const key = privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, Buffer.from(envelope.wrappedKey, "base64"));
  let plaintext;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
    decipher.setAAD(Buffer.from(JSON.stringify(context)));
    decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
    plaintext = Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]);
    const { values } = JSON.parse(plaintext.toString());
    if (!values || typeof values.SESSION_SECRET !== "string" || values.SESSION_SECRET.length < 32) throw new Error("Incomplete configuration archive");
    for (const [name, value] of Object.entries(values)) if (!allowed.has(name) || typeof value !== "string" || Buffer.byteLength(value) > 8192) throw new Error("Invalid configuration archive");
    for (const name of ["MFA_ENCRYPTION_KEY", "PRIVATE_MEDIA_SIGNING_KEY"]) if (values[name] && values[name].length < 32) throw new Error("Invalid recovery key");
    const google = values.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEYS || values.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY;
    if (google && google.split(",").map(value => value.trim()).filter(Boolean).some(value => Buffer.from(value, "base64").length !== 32)) throw new Error("Invalid recovery keyring");
    // A trusted offline drill may check current encrypted records in-memory.
    // Its return value is ignored; this API still returns metadata only.
    verifyValues(values);
    return { version: 1, run: context.run, createdAt: context.createdAt, deploymentSha: context.deploymentSha, keys: Object.keys(values).sort(), verified: true };
  } finally { key.fill(0); plaintext?.fill(0); }
}

export async function boundedJson(response) {
  if (!response.body) throw Object.assign(new Error("Configuration service unavailable"), { httpStatus: response.status });
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > 262144) { await reader.cancel(); throw new Error("Invalid configuration response"); }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (!response.ok) {
      // Classify only fixed public denial shapes. Never retain or print the
      // provider callback URL, nonce, arbitrary error text or response body.
      const denial = body?.protection?.vercel_auth_enabled === true ? "hosting-protection"
        : body?.error === "Unauthorized" ? "application-identity" : "unclassified";
      throw Object.assign(new Error("Configuration service unavailable"), { httpStatus: response.status, denial });
    }
    return body;
  } finally { reader.releaseLock(); }
}

async function workflowIdentity(audience) {
  const tokenUrl = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  tokenUrl.searchParams.set("audience", audience);
  const identity = await boundedJson(await fetch(tokenUrl, { headers: { authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` }, signal: AbortSignal.timeout(15000), redirect: "error" }));
  if (typeof identity.value !== "string" || identity.value.length > 10000) throw new Error("Backup identity unavailable");
  console.log("::add-mask::" + identity.value);
  // Inspect only expected-claim equality, never claim values or the JWT. This
  // is diagnostic, not signature verification or authorization authority.
  const matches = identityClaimMatches(identity.value, audience);
  console.log("Backup identity expected-claim matches", matches);
  if (Object.values(matches).some(value => !value)) throw new Error("Backup identity context mismatch");
  return identity.value;
}

export function identityClaimMatches(token, audience) {
  let claims;
  try { claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()); }
  catch { claims = {}; }
  return {
    issuer: claims.iss === "https://token.actions.githubusercontent.com",
    audience: claims.aud === audience,
    repository: claims.repository === "Cool-Ass/CoolInk",
    repositoryId: claims.repository_id === "1341372006",
    ownerId: claims.repository_owner_id === "319302461",
    branch: claims.ref === "refs/heads/main",
    workflow: claims.workflow_ref === "Cool-Ass/CoolInk/.github/workflows/backup.yml@refs/heads/main",
    subject: claims.sub === "repo:Cool-Ass@319302461/CoolInk@1341372006:ref:refs/heads/main",
  };
}

export function configurationRequestHeaders(recipientIdentity, edgeIdentity) {
  return { authorization: `Bearer ${recipientIdentity}`, "x-vercel-trusted-oidc-idp-token": edgeIdentity, "content-type": "application/json" };
}

async function capture(directory) {
  const run = `${process.env.GITHUB_RUN_ID}:${process.env.GITHUB_RUN_ATTEMPT}`;
  if (process.env.GITHUB_REPOSITORY !== "Cool-Ass/CoolInk" || process.env.GITHUB_REF !== "refs/heads/main" || !/^\d{1,30}:\d{1,10}$/.test(run)) throw new Error("Untrusted backup context");
  const expectedSha = process.env.GITHUB_SHA;
  if (!/^[a-f0-9]{40}$/.test(expectedSha ?? "")) throw new Error("Untrusted deployment revision");
  // A staged production build can supply current keys without promoting public
  // domains. Only this project's observed Vercel naming scope is permitted.
  const deployment = configurationDeploymentUrl(process.env.CONFIG_ESCROW_DEPLOYMENT_URL);
  const pair = generateKeyPairSync("rsa", { modulusLength: 3072 });
  const der = pair.publicKey.export({ format: "der", type: "spki" });
  const recipient = createHash("sha256").update(der).digest("hex");
  // Edge protection has a fixed scoped audience; application authorization
  // independently binds its token to this ephemeral recipient.
  captureStage = "recipient-identity";
  const recipientIdentity = await workflowIdentity(`${endpoint}?recipient=${recipient}`);
  captureStage = "edge-identity";
  const edgeIdentity = await workflowIdentity("https://github.com/Cool-Ass");
  captureStage = "sealed-envelope";
  const envelope = await boundedJson(await fetch(new URL("/api/cron/config-escrow", deployment), {
    method: "POST", headers: configurationRequestHeaders(recipientIdentity, edgeIdentity),
    body: JSON.stringify({ publicKey: der.toString("base64") }), signal: AbortSignal.timeout(30000), redirect: "error",
  }));
  captureStage = "recipient-revision";
  if (envelope.context?.recipient !== recipient || !/^[a-f0-9]{40}$/.test(envelope.context?.deploymentSha ?? "")
    || (!productionHosts.has(deployment.hostname) && envelope.context.deploymentSha !== expectedSha)) throw new Error("Configuration recipient or revision mismatch");
  const privateKey = pair.privateKey.export({ format: "pem", type: "pkcs8" });
  captureStage = "envelope-verification";
  const manifest = verifyConfigurationEnvelope(envelope, privateKey, run);
  captureStage = "private-archive-write";
  await mkdir(directory, { recursive: true, mode: 0o700 });
  // These files may only be uploaded inside the password-encrypted backup archive.
  await writeFile(resolve(directory, "recipient-private.pem"), privateKey, { mode: 0o600 });
  await writeFile(resolve(directory, "sealed.json"), JSON.stringify(envelope), { mode: 0o600 });
  await writeFile(resolve(directory, "manifest.json"), JSON.stringify(manifest), { mode: 0o600 });
  console.log("Runtime configuration sealed and locally verified; no rotation performed");
}

export function configurationDeploymentUrl(value) {
  const deployment = new URL(value || "https://coolinktattoo.studio");
  if (deployment.protocol !== "https:" || deployment.username || deployment.password || deployment.port || deployment.pathname !== "/" || deployment.search || deployment.hash
    || !(productionHosts.has(deployment.hostname) || /^cool(?:-ink)?-[a-z0-9]{9}-cool-ass\.vercel\.app$/.test(deployment.hostname))) throw new Error("Untrusted deployment URL");
  return deployment;
}

async function verify(directory) {
  const envelope = JSON.parse(await readFile(resolve(directory, "sealed.json"), "utf8"));
  const privateKey = await readFile(resolve(directory, "recipient-private.pem"), "utf8");
  const manifest = JSON.parse(await readFile(resolve(directory, "manifest.json"), "utf8"));
  const actual = verifyConfigurationEnvelope(envelope, privateKey, manifest.run);
  if (JSON.stringify(actual) !== JSON.stringify(manifest)) throw new Error("Configuration manifest mismatch");
  console.log("Runtime configuration envelope verified offline; runtime login proof remains separate");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, directory] = process.argv.slice(2);
  const operation = mode === "capture" ? capture : mode === "verify" ? verify : null;
  if (!operation || !directory) { console.error("Configuration backup requires capture/verify and a private directory"); process.exitCode = 1; }
  else await operation(resolve(directory)).catch(error => {
    // Only fixed stage names and numeric HTTP status; never body, URL, token,
    // decrypted values or untrusted exception messages.
    console.error("Configuration backup failed (private details suppressed)", { stage: mode === "capture" ? captureStage : "offline-verification", ...(Number.isInteger(error?.httpStatus) && error.httpStatus >= 100 && error.httpStatus <= 599 ? { httpStatus: error.httpStatus } : {}), ...(["hosting-protection", "application-identity", "unclassified"].includes(error?.denial) ? { denial: error.denial } : {}) });
    process.exitCode = 1;
  });
}
