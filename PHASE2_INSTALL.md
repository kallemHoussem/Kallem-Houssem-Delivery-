# Phase 2 — install

From the folder that contains `kallem-houssem-delivery/`:

    npx create-next-app@15 web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
    cd web
    npm install @supabase/supabase-js @supabase/ssr next-intl@4 zod

Then copy everything from this ZIP's `web/` over your new `web/` (accept overwrite), and DELETE:
    src/app/layout.tsx
    src/app/page.tsx

Create `.env.local` from `.env.example`, then `npm run dev`.
