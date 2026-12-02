-- Rollback for security_acl_hardening.
-- Restores the audited pre-change grants; does not modify table data.
begin;

grant truncate, references, trigger, maintain
  on all tables in schema public to authenticated;

alter default privileges for role postgres in schema public
  grant truncate, references, trigger, maintain on tables to anon, authenticated;

commit;
