const { execFileSync } = require("node:child_process");
const { appendFileSync } = require("node:fs");
const { requireTestProject, requireTestDatabase } = require("./dryRunTestEnv.cjs");
if (process.env.CI !== "true" || !process.env.GITHUB_ENV) throw new Error("Local stack export is CI-only");
const status = JSON.parse(execFileSync("npx", ["--yes", "supabase@3.5.0", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }));
const values = {
  DRY_RUN_LOCAL_STACK: "1",
  DRY_RUN_SUPABASE_URL: status.API_URL,
  DRY_RUN_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
  DRY_RUN_DIRECT_URL: `${status.DB_URL}?connection_limit=2&pool_timeout=30`,
};
requireTestProject(values); requireTestDatabase(values);
if (!values.DRY_RUN_SUPABASE_PUBLISHABLE_KEY) throw new Error("Local anon key missing");
console.log(`::add-mask::${values.DRY_RUN_SUPABASE_PUBLISHABLE_KEY}`);
Object.assign(values, {
  DATABASE_URL: values.DRY_RUN_DIRECT_URL, DIRECT_URL: values.DRY_RUN_DIRECT_URL,
  NEXT_PUBLIC_SUPABASE_URL: values.DRY_RUN_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: values.DRY_RUN_SUPABASE_PUBLISHABLE_KEY,
});
for (const [key, value] of Object.entries(values)) {
  if (typeof value !== "string" || /[\r\n]/.test(value)) throw new Error("Invalid local environment");
  appendFileSync(process.env.GITHUB_ENV, `${key}=${value}\n`);
}
console.log("Disposable local test environment verified; no hosted database credentials used.");
