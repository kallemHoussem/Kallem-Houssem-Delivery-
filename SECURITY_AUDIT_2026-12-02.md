# Kallem Delivery — Security & Runtime Audit

**Date:** 2026-12-02  
**Local project:** `C:\Users\ay3af\web`  
**Supabase project:** `kallemhoussemdelivery` (`ievujuluvcxejsuweflg`)  
**Database:** PostgreSQL 17.12, region `eu-central-1`

## Completed

- Rebuilt and restarted the local Next.js production server.
- Replaced the static health response with a real Supabase connectivity check using the publishable/anon key only. It returns a generic 503 when the database is unavailable and does not expose internal error text.
- Added server-side role checks to the merchant and driver layouts. Authentication alone is no longer sufficient to enter those areas.
- Applied production migration `20261202002826_security_acl_hardening`.
  - Removed `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` from `anon` and `authenticated` on all 34 public tables.
  - Removed the same elevated privileges from default table grants for objects created by `postgres` in `public`.
  - Did not alter table data, RLS policies, ordinary CRUD grants, or existing RPC execution grants.
- Verified after migration: 34 public tables remain; zero tables grant those elevated privileges to API roles; zero matching elevated privileges remain in the relevant `postgres` default table ACL.
- Saved the rollback SQL at `supabase/manual/security_acl_hardening_rollback.sql`.

## Verification

| Check | Result |
|---|---:|
| Automated tests | 16 passed, 0 failed |
| ESLint | Passed |
| TypeScript | Passed |
| Next.js production build | Passed |
| Full `npm audit` | 0 known vulnerabilities |
| `/api/health` | HTTP 200; database check OK |
| `/ar`, `/fr` | HTTP 200 |
| Unauthenticated `/fr/merchant` | Redirects to login |

## Supabase security observations

- RLS is enabled on all 34 public tables.
- Before hardening, `authenticated` had all four elevated table privileges listed above on all 34 tables. These are now revoked.
- 72 public functions use `SECURITY DEFINER`; 52 are executable by `authenticated`, and 20 are internal-only. Static review found identity/role/ownership checks in all 52 exposed functions; all 20 `admin_*` functions check `is_admin()`. The Supabase linter still reports these as warnings because they are SECURITY DEFINER functions; that warning alone does not establish an authorization bypass.
- The guard triggers and `is_privileged()` are SECURITY INVOKER, not SECURITY DEFINER. The earlier concern about `current_user` being elevated inside those guards was checked and ruled out.
- Remaining security warning: **Leaked Password Protection is disabled**. This requires enabling in Supabase Auth password-security settings; it was not changed by SQL.
- Performance warning: **80 multiple-permissive-policy findings**. These are policy overlaps/performance warnings, not by themselves proof of data exposure. Consolidate only after regression testing.
- Storage buckets observed: `driver-documents` is private; `product-images` and `store-media` are public media buckets. Storage object count at audit time: 0.

## Configuration and deployment limits

- Local `.env.local` contains only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `SUPABASE_SERVICE_ROLE_KEY`, `KONNECT_API_KEY`, and `KONNECT_WALLET_ID` are not configured locally. Online payment webhooks/trusted server operations therefore cannot work until those are supplied securely. Checkout remains COD-only in the current app.
- The Supabase organization is on the Free plan; automatic daily database backups are not included. A database dump was not available from this machine because the Supabase CLI and `pg_dump` were not installed and no database connection password was configured. The applied SQL changes only permissions and have a rollback script; no application data was modified.
- Local source backup: `C:\Users\ay3af\web-backups\web-before-fix-20261202-010457.zip` (verified ZIP; includes `.env.local`).
- Git history backup: `C:\Users\ay3af\web-backups\web-repository-20261202.bundle` (verified with `git bundle verify`; includes the local audit commit).
- Changes are committed locally as `a32ef13` on `feat/pwa-registration`. Nothing was pushed to GitHub or deployed to Vercel. The local branch and observed remote branches have divergent histories, and no matching Vercel project/production deployment was verified.

## Remaining actions

1. Enable Leaked Password Protection in Supabase Auth settings.
2. Obtain and store required server-side secrets through a secure local/hosting environment—not in chat and never under a `NEXT_PUBLIC_` variable.
3. Restore the missing historical Supabase migration files before using the local migration chain for future automated deployments.
4. Reconcile the local Git branch with the intended remote branch before pushing or deploying.
5. Review the 80 overlapping RLS policies for performance, preserving existing authorization semantics.
