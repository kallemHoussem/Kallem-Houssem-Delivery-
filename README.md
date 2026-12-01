# Kallem Houssem Delivery

A bilingual (Arabic/French) delivery marketplace for Bizerte, Tunisia. The Next.js application includes customer ordering, merchant operations, driver dispatch, parcel requests, and an administration workspace.

## Stack

- Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4
- Supabase Auth, Postgres, PostGIS, Storage, and Realtime
- `next-intl` locales: Arabic (`ar`, RTL) and French (`fr`, LTR)
- Progressive Web App manifests and a production service worker

## Local development

```powershell
npm ci
Copy-Item .env.example .env.local
# Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
npm run dev
```

Open `http://localhost:3000/fr` or `http://localhost:3000/ar`.

## Environment configuration

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only access for the payment webhook and trusted backend tasks. Never expose it to browser code. |
| `KONNECT_API_KEY` | Konnect API integration credential; not needed while COD-only checkout is active |
| `KONNECT_WALLET_ID` | Receiving Konnect wallet; not needed while COD-only checkout is active |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional browser Web Push subscription key |
| `VAPID_PRIVATE_KEY` | Optional server-side VAPID signing key; never expose it to the browser |
| `VAPID_SUBJECT` | VAPID contact URI, normally a mailto or HTTPS URL |

Never commit `.env.local` or production secrets. The committed `.env.example` contains placeholders only.

## Payments

Checkout is intentionally **cash on delivery only** for the current phase. The customer checkout form submits `cod`, and the connected Supabase project currently has `cod_enabled=true` and `online_payments_enabled=false`. Do not enable online payments until the Konnect create/return/reconciliation flow has been completed and tested with provider credentials.

## Notifications

- The push opt-in now saves the subscription using the actual database shape: `push_subscriptions.keys` JSONB.
- Users can enable and disable notifications; subscription endpoints are scoped to the signed-in user.
- Supabase Realtime displays bilingual notifications as browser notifications while the PWA is open.
- The service worker handles remote push events and safely opens only same-origin destinations.
- True background Web Push delivery while the app is closed still requires VAPID keys and a deployed server-side sender. Do not advertise background delivery until that sender is configured and tested.

## Supabase database

The connected project is `kallemhoussemdelivery` in `eu-central-1`. Its existing marketplace tables, PostGIS functions, storage buckets, RLS policies, and RPC functions are present.

The migrations `20261201150654_security_push_fixes.sql` and `20261201151643_function_search_path_hardening.sql` are applied to that existing project and committed here. They:
- Restrict order items, order history, and live driver locations to the customer, store team, assigned driver, or admin.
- Restrict public product options to approved products in approved stores.
- Pin search paths for trigger / utility functions and keep the product-moderation setting helper narrowly scoped.
- Revoke direct client execution of internal event-trigger helpers.
- Optimize auth-context evaluation in RLS policies.
- Add an index for per-user push-subscription lookup.

The Phase 5 driver migration is preserved at `supabase/manual/0008_driver.sql`. The earlier Phase 1–4 migration files were not present in the supplied project materials, so this repository alone cannot recreate a fresh Supabase database. Preserve the existing Supabase project or restore those earlier migration files before provisioning a new environment. Apply the driver SQL only to a database that already has its prerequisite driver, order, store, delivery, and role tables/functions.

Optional driver-offer expiry scheduling requires `pg_cron` and is documented at the bottom of `supabase/manual/0008_driver.sql`.

## Progressive Web App

- Customer, admin, merchant, and driver manifests are provided.
- The service worker is registered automatically in production builds.
- Static Next.js assets and app icons are cached; API responses and authenticated pages are never cached.
- Navigation while offline falls back to the bilingual offline page.
- The service worker displays push notifications and only opens same-origin destinations when tapped.
- Install from the browser's native “Install app” / “Add to Home Screen” action when served over HTTPS (or localhost during testing).

## Quality checks

```powershell
npm test
npm run lint
npx tsc --noEmit
npm audit --omit=dev
npm run build
npm run start
```

`npm run build` uses the standard Next.js production builder so the output is compatible with `next start`. The development script uses Turbopack.

## Launch checklist

Before a public launch:
1. Test login, signup, checkout, order status, parcel, and notifications with real customer, merchant, driver, and admin accounts.
2. Configure production-only environment variables in the hosting provider; do not copy local secrets into Git.
3. Configure and test a server-side Web Push sender before promising background notifications.
4. Configure Konnect only after the complete online-payment flow is implemented.
5. Connect the Git repository to a hosting provider and run a production deployment smoke test.
6. Enable Supabase leaked-password protection and review the remaining database security advisories.
