const path = require("path");
const { spawnSync } = require("child_process");
const { loadDryRunEnvironment, requireTestDatabase, requireTestProject } = require("./dryRunTestEnv.cjs");

const root = path.resolve(__dirname, "..");
const values = loadDryRunEnvironment();
const databaseUrl = requireTestDatabase(values);
requireTestProject(values);

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  DIRECT_URL: databaseUrl,
};
const prismaCli = require.resolve("prisma/build/index.js");

function run(args) {
  const result = spawnSync(process.execPath, [prismaCli, ...args], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

// Ten projekt jest przeznaczony wyłącznie do testów. Reset omija historyczne
// migracje delta, które powstały po pierwszym utworzeniu produkcyjnej bazy.
run(["db", "push", "--force-reset", "--accept-data-loss"]);

// Prisma odtwarza schemat, a te migracje dodają zabezpieczenia specyficzne dla
// Supabase: blokadę Data API i prywatny magazyn inspiracji.
for (const migration of [
  "20260825050000_lock_down_public_data_api",
  "20260912200000_private_inspiration_storage",
  "20261002010000_google_export_outbox",
  "20261003050000_privacy_execution_guard",
  "20261003081000_privacy_guard_correction",
  "20261013103500_flash_guards",
  "20261013110500_aftercare_hooks",
  "20261013113500_session_signature_guards",
  "20261013120500_assistant_draft_guards",
  "20261013130500_marketing_guards",
  "20261014020500_voucher_guards",
  "20261208010000_pin_google_export_search_path",
  "20261208020000_client_access_storage_guard",
]) {
  run([
    "db",
    "execute",
    "--file",
    path.join("prisma", "migrations", migration, "migration.sql"),
    "--schema",
    path.join("prisma", "schema.prisma"),
  ]);
}
