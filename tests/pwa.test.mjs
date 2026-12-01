import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");
const manifests = [
  ["public/manifest.webmanifest", "/fr"],
  ["public/manifest-admin.webmanifest", "/fr/admin"],
  ["public/manifest-driver.webmanifest", "/fr/driver"],
  ["public/manifest-merchant.webmanifest", "/fr/merchant"],
];

test("all PWA manifests have a stable launch URL and installable PNG icons", () => {
  for (const [path, startUrl] of manifests) {
    const manifest = JSON.parse(read(path));
    assert.equal(manifest.start_url, startUrl, `${path} start_url`);
    assert.equal(manifest.scope, "/", `${path} scope supports locale and in-app navigation`);
    for (const size of [192, 512]) {
      const icon = manifest.icons.find((item) => item.type === "image/png" && item.sizes === `${size}x${size}`);
      assert.ok(icon, `${path} has ${size}px PNG icon`);
      const iconPath = join(root, "public", icon.src.replace(/^\//, ""));
      assert.ok(existsSync(iconPath), `${iconPath} exists`);
      const bytes = readFileSync(iconPath);
      assert.equal(bytes.readUInt32BE(16), size, `${iconPath} width`);
      assert.equal(bytes.readUInt32BE(20), size, `${iconPath} height`);
    }
  }
});

test("production layout registers the service worker", () => {
  const layout = read("src/app/[locale]/layout.tsx");
  const register = read("src/components/PWARegister.tsx");
  assert.match(layout, /<PWARegister\s*\/>/);
  assert.ok(register.includes('.register("/sw.js"'));
  assert.doesNotMatch(register, /let registration/);
});

test("service worker keeps private APIs out of cache and has offline fallback", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /request\.method\s*!==\s*"GET"/);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /fetch\(request\)\.catch/);
  assert.match(sw, /caches\.match\(OFFLINE_URL\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.match(sw, /addEventListener\("push"/);
  assert.match(sw, /showNotification\(/);
  assert.match(sw, /addEventListener\("notificationclick"/);
  assert.match(sw, /target\.origin === self\.location\.origin/);
});

test("offline page is bilingual and parcel category is actionable", () => {
  const offline = read("public/offline.html");
  const home = read("src/app/[locale]/page.tsx");
  assert.match(offline, /ماكش متصل بالإنترنت/);
  assert.match(offline, /Vous êtes hors connexion/);
  assert.match(home, /href=\{user \? "\/parcels" : "\/signup"\}/);
});

test("production build uses the Next.js production server format", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts.build, "next build");
});

test("push subscriptions persist the Web Push keys in the database JSON column", () => {
  const route = read("src/app/api/push/subscribe/route.ts");
  assert.match(route, /keys:\s*parsed\.data\.keys/);
  assert.doesNotMatch(route, /p256dh:\s*parsed\.data\.keys\.p256dh/);
  assert.doesNotMatch(route, /user_agent:/);
});

test("push opt-in reports subscription failures and can disable an existing subscription", () => {
  const component = read("src/components/PushOptIn.tsx");
  assert.match(component, /\/api\/push\/subscribe/);
  assert.match(component, /\/api\/push\/unsubscribe/);
  assert.match(component, /Notification\.permission/);
  assert.match(component, /role="alert"/);
});

test("notification opt-in displays realtime database events and supports browsers without VAPID", () => {
  const component = read("src/components/PushOptIn.tsx");
  assert.match(component, /postgres_changes/);
  assert.match(component, /registration\.showNotification/);
  assert.match(component, /if \(vapid && "PushManager" in window\)/);
});

test("checkout stays cash-on-delivery only", () => {
  const checkout = read("src/components/CheckoutForm.tsx");
  assert.match(checkout, /name="payment" value="cod"/);
  assert.doesNotMatch(checkout, /name="payment" value="online"/);
});

test("database security migration scopes order data and driver locations", () => {
  const migration = read("supabase/migrations/20261201150654_security_push_fixes.sql");
  assert.match(migration, /public\.is_order_customer\(order_id\)/);
  assert.match(migration, /public\.is_order_store_member\(order_id\)/);
  assert.match(migration, /public\.driver_has_order\(order_id\)/);
  assert.match(migration, /revoke all on function public\.rls_auto_enable\(\)/);
});

test("notification opt-in remembers realtime consent and can turn it off without VAPID", () => {
  const component = read("src/components/PushOptIn.tsx");
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /localStorage\.removeItem/);
  assert.match(component, /if \(done \|\| existing\)/);
});

test("Supabase trigger helpers use pinned search paths without exposing private settings", () => {
  const migration = read("supabase/migrations/20261201151643_function_search_path_hardening.sql");
  assert.match(migration, /alter function public\.guard_products\(\) set search_path = ''/);
  assert.match(migration, /ps\.is_public or ps\.key = 'auto_approve_products' or public\.is_admin\(\)/);
  assert.match(migration, /grant execute on function public\.setting_bool\(text, boolean\) to authenticated/);
  assert.match(migration, /revoke all on function public\.setting_bool\(text, boolean\) from public, anon/);
});
