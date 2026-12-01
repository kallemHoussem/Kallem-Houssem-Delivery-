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
# Fill in the Supabase project URL and anon key in .env.local
npm run dev
```

Open `http://localhost:3000/fr` or `http://localhost:3000/ar`.

## Environment configuration

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only access used by the payment webhook. Never expose it to browser code. |
| `KONNECT_API_KEY` | Konnect API integration credential |
| `KONNECT_WALLET_ID` | Receiving Konnect wallet |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Browser push subscription key |
| `VAPID_PRIVATE_KEY` | Server-side VAPID signing key; never expose it to the browser |

The current customer checkout exposes cash on delivery. The Konnect adapter and webhook endpoint are not a complete online-checkout flow yet, so do not enable online payments in platform settings until payment creation, return handling, and reconciliation have been completed and tested. Push subscription storage is present, but VAPID keys and a notification sender are still required for delivered push notifications.

## Supabase database

The application expects its marketplace schema, PostGIS functions, RLS policies, storage buckets, and RPC functions to be provisioned in Supabase. The connected project responds to the public store API, and the application tables plus the tested read-only RPC endpoints are present. Authenticated RLS behavior still needs live verification with real customer, merchant, driver, and admin accounts.

Only the Phase 5 driver SQL file (`supabase/manual/0008_driver.sql`) was available in the supplied project materials. The earlier Phase 1–4 schema migrations were not present in the project archive, so this repository alone cannot recreate a fresh Supabase database. Preserve the existing Supabase project or restore those earlier migration files before provisioning a new environment. Apply the driver SQL only to a database that already has the prerequisite driver, order, store, delivery, and role tables/functions.

Optional driver-offer expiry scheduling requires `pg_cron` and is documented at the bottom of `supabase/manual/0008_driver.sql`.

## Progressive Web App

- Customer, admin, merchant, and driver manifests are provided.
- The service worker is registered automatically in production builds.
- Static Next.js assets and app icons are cached; API responses and authenticated pages are never cached.
- Navigation while offline falls back to the bilingual offline page.
- The service worker displays push notifications and only opens same-origin destinations when tapped; a VAPID-backed sender is still required.
- Install from the browser's native “Install app” / “Add to Home Screen” action when served over HTTPS (or localhost during testing).

## Quality checks

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run start
```

`npm run build` uses the standard Next.js production builder so the output is compatible with `next start`. The development script uses Turbopack.

## Important production checks

Before launch, verify Supabase RLS policies with real customer, merchant, driver, and admin accounts; configure production-only secrets in the hosting provider; configure Konnect only after the full online-payment flow is implemented; configure VAPID and a push sender before advertising push notifications; and run a live end-to-end order with a real test merchant and driver.
