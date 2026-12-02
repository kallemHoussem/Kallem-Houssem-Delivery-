import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");

test("health endpoint verifies Supabase database connectivity without exposing internals", () => {
  const route = read("src/app/api/health/route.ts");
  assert.match(route, /createClient/);
  assert.match(route, /NEXT_PUBLIC_SUPABASE_URL/);
  assert.match(route, /NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  assert.match(route, /\.from\(["']stores["']\)/);
  assert.match(route, /\.select\(["']id["']\)/);
  assert.match(route, /status:\s*503/);
  assert.doesNotMatch(route, /error\.message/);
  assert.doesNotMatch(route, /SUPABASE_SERVICE_ROLE_KEY/);
});

test("merchant and driver areas enforce role checks in their server layouts", () => {
  const merchant = read("src/app/[locale]/merchant/layout.tsx");
  const driver = read("src/app/[locale]/driver/layout.tsx");
  assert.match(merchant, /requireRole/);
  assert.match(merchant, /MERCHANT_ROLES/);
  assert.match(driver, /requireRole/);
  assert.match(driver, /DRIVER_ROLES/);
  assert.doesNotMatch(merchant, /requireUser/);
  assert.doesNotMatch(driver, /requireUser/);
});

test("database ACL hardening removes API-role table administration and future default grants", () => {
  const sql = read("supabase/manual/security_acl_hardening.sql");
  assert.match(sql, /revoke\s+truncate,\s*references,\s*trigger,\s*maintain/i);
  assert.match(sql, /alter default privileges for role postgres in schema public\s+revoke truncate, references, trigger, maintain on tables from anon, authenticated/i);
  assert.match(sql, /has_table_privilege\('authenticated', c\.oid, 'TRUNCATE'\)/i);
  assert.match(sql, /defaclobjtype = 'r'/i);
  assert.match(sql, /raise exception/i);
  assert.doesNotMatch(sql, /revoke execute on functions/i);
});

test("database ACL rollback restores only the exact grants removed by the hardening", () => {
  const sql = read("supabase/manual/security_acl_hardening_rollback.sql");
  assert.match(sql, /grant truncate, references, trigger, maintain\s+on all tables in schema public to authenticated/i);
  assert.match(sql, /alter default privileges for role postgres in schema public\s+grant truncate, references, trigger, maintain on tables to anon, authenticated/i);
});
