-- SECURITY HARDENING - REVOKE UNNECESSARY TABLE ADMIN PRIVILEGES.
-- Audited target: kallemhoussemdelivery (PostgreSQL 17).
-- Before change: authenticated had TRUNCATE, REFERENCES, TRIGGER and MAINTAIN
-- on all 34 public application tables; anon had none of these on existing tables.
-- All public application tables are owned by postgres.
--
-- This migration does not modify table data, RLS policies, or RPC execute grants.

revoke truncate, references, trigger, maintain
  on all tables in schema public from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;

do $$
begin
  if exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and (
        has_table_privilege('anon', c.oid, 'TRUNCATE')
        or has_table_privilege('authenticated', c.oid, 'TRUNCATE')
        or has_table_privilege('anon', c.oid, 'REFERENCES')
        or has_table_privilege('authenticated', c.oid, 'REFERENCES')
        or has_table_privilege('anon', c.oid, 'TRIGGER')
        or has_table_privilege('authenticated', c.oid, 'TRIGGER')
        or has_table_privilege('anon', c.oid, 'MAINTAIN')
        or has_table_privilege('authenticated', c.oid, 'MAINTAIN')
      )
  ) then
    raise exception 'security hardening failed: API roles retain elevated table privileges';
  end if;

  if exists (
    select 1
    from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = 'postgres'::regrole
      and d.defaclnamespace = 'public'::regnamespace
      and d.defaclobjtype = 'r'
      and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
      and a.privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN')
  ) then
    raise exception 'security hardening failed: future public tables retain elevated API privileges';
  end if;
end
$$;
