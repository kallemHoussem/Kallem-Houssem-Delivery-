-- Restrict order-related rows and live driver positions to the parties of the order.
drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items
for select to authenticated
using (
  public.is_order_customer(order_id)
  or public.is_order_store_member(order_id)
  or public.driver_has_order(order_id)
);

drop policy if exists order_history_select on public.order_status_history;
create policy order_history_select on public.order_status_history
for select to authenticated
using (
  public.is_order_customer(order_id)
  or public.is_order_store_member(order_id)
  or public.driver_has_order(order_id)
);

drop policy if exists driver_locations_tracking on public.driver_locations;
create policy driver_locations_tracking on public.driver_locations
for select to authenticated
using (
  order_id is not null
  and (
    public.is_order_customer(order_id)
    or public.is_order_store_member(order_id)
    or public.driver_has_order(order_id)
  )
);

-- Only approved catalogue options are publicly readable.
drop policy if exists option_groups_read on public.product_option_groups;
create policy option_groups_read on public.product_option_groups
for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_option_groups.product_id
      and p.moderation_status = 'approved'
      and s.status = 'approved'
  )
);

drop policy if exists options_read on public.product_options;
create policy options_read on public.product_options
for select to anon, authenticated
using (
  exists (
    select 1
    from public.product_option_groups g
    join public.products p on p.id = g.product_id
    join public.stores s on s.id = p.store_id
    where g.id = product_options.group_id
      and p.moderation_status = 'approved'
      and s.status = 'approved'
  )
);

-- This event-trigger function is internal; it must not be exposed through the Data API.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
-- The generic setting reader could expose private platform configuration and is not used by the app client.
revoke all on function public.setting_bool(text, boolean) from public, anon, authenticated;

-- Avoid re-evaluating auth context once per row in RLS policies.
do $$
declare
  p record;
  v_using text;
  v_check text;
  v_roles text;
begin
  for p in
    select *
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.uid()%'
      )
  loop
    v_using := case when p.qual is null then null
      else replace(p.qual, 'auth.uid()', '(select auth.uid())') end;
    v_check := case when p.with_check is null then null
      else replace(p.with_check, 'auth.uid()', '(select auth.uid())') end;
    v_roles := array_to_string(p.roles, ', ');

    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    execute format(
      'create policy %I on %I.%I as %s for %s to %s%s%s',
      p.policyname, p.schemaname, p.tablename, lower(p.permissive), p.cmd, v_roles,
      case when v_using is null then '' else format(' using (%s)', v_using) end,
      case when v_check is null then '' else format(' with check (%s)', v_check) end
    );
  end loop;
end $$;

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);
