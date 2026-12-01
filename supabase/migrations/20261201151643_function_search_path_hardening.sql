-- Pin search_path for all trigger / utility functions reported by the database linter.
alter function public.is_privileged() set search_path = '';
alter function public.set_updated_at() set search_path = '';
alter function public.guard_profiles() set search_path = '';
alter function public.guard_merchants() set search_path = '';
alter function public.guard_stores() set search_path = '';
alter function public.guard_products() set search_path = '';
alter function public.guard_drivers() set search_path = '';
alter function public.order_transition_allowed(public.order_status, public.order_status) set search_path = '';
alter function public.guard_orders() set search_path = '';
alter function public.ledger_immutable() set search_path = '';
alter function public.guard_deliveries() set search_path = '';
alter function public.storage_store_id(text) set search_path = '';

-- Product creation triggers use this helper. Keep it callable by authenticated users,
-- but only expose public boolean settings and the single moderation switch it needs.
create or replace function public.setting_bool(_key text, _default boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce((
    select (ps.value #>> '{}')::boolean
    from public.platform_settings ps
    where ps.key = _key
      and (ps.is_public or ps.key = 'auto_approve_products' or public.is_admin())
  ), _default);
$function$;

revoke all on function public.setting_bool(text, boolean) from public, anon;
grant execute on function public.setting_bool(text, boolean) to authenticated;
