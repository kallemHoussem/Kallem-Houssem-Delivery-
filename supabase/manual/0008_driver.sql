-- 0008_driver.sql — Phase 5: driver app support (registration, dispatch, delivery flow, earnings).
-- Dispatch here is the basic version (nearest online driver, one offer at a time).
-- Phase 7 adds admin override, payments/ledger posting and scheduling hardening.

-- ───────────── Driver documents (private bucket paths, readable by owner + admins only) ─────────────
alter table public.drivers
  add column if not exists id_doc_path      text,
  add column if not exists license_doc_path text;

-- ───────────── Drivers cannot toggle availability while on a delivery ─────────────
create or replace function public.guard_drivers()
returns trigger language plpgsql as $$
begin
  if public.is_privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.availability := 'offline';
    new.rating_avg := 0; new.rating_count := 0; new.reviewed_by := null; new.reviewed_at := null;
  else
    if (new.status, new.rating_avg, new.rating_count, new.reviewed_by, new.reviewed_at)
       is distinct from (old.status, old.rating_avg, old.rating_count, old.reviewed_by, old.reviewed_at) then
      raise exception 'approval and rating fields are admin-only' using errcode = '42501';
    end if;
    if new.availability <> old.availability then
      if new.status <> 'approved' then
        raise exception 'driver is not approved' using errcode = '42501';
      end if;
      if old.availability = 'busy' or new.availability = 'busy' then
        raise exception 'availability is managed by the system during a delivery' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- ───────────── Driver approval grants / removes the driver role ─────────────
create or replace function public.sync_driver_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' then
    insert into public.user_roles (user_id, role) values (new.id, 'driver') on conflict do nothing;
  elsif tg_op = 'UPDATE' and old.status = 'approved' then
    delete from public.user_roles where user_id = new.id and role = 'driver';
    update public.drivers set availability = 'offline' where id = new.id and availability <> 'busy';
  end if;
  return new;
end;
$$;
create trigger trg_sync_driver_role after insert or update of status on public.drivers
  for each row execute function public.sync_driver_role();

-- ───────────── Dispatch: offer a ready order to the nearest eligible online driver ─────────────
create or replace function public.dispatch_order(_order_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; st public.stores;
  v_radius numeric; v_timeout int; v_driver uuid; v_delivery uuid;
begin
  select * into o from public.orders where id = _order_id for update;
  if not found or o.delivery_mode <> 'platform' or o.status not in ('accepted', 'preparing', 'ready') then
    return null;
  end if;

  -- A driver already took it, or a live offer is waiting for an answer.
  select id into v_delivery from public.deliveries
   where order_id = _order_id
     and (status in ('accepted', 'at_pickup', 'picked_up') or (status = 'offered' and expires_at > now()))
   limit 1;
  if found then return v_delivery; end if;

  select * into st from public.stores where id = o.store_id;
  select (value #>> '{}')::numeric into v_radius  from public.platform_settings where key = 'driver_offer_radius_km';
  select (value #>> '{}')::int     into v_timeout from public.platform_settings where key = 'driver_offer_timeout_seconds';
  v_radius  := coalesce(v_radius, 5);
  v_timeout := coalesce(v_timeout, 45);

  select d.id into v_driver
  from public.drivers d
  where d.status = 'approved' and d.availability = 'online'
    and d.current_location is not null
    and d.last_seen_at > now() - interval '10 minutes'
    and extensions.st_dwithin(d.current_location, st.location, v_radius * 1000)
    and not exists (select 1 from public.deliveries x where x.order_id = _order_id and x.driver_id = d.id)
  order by extensions.st_distance(d.current_location, st.location)
  limit 1;

  if v_driver is null then return null; end if;

  insert into public.deliveries (order_id, driver_id, status, expires_at, driver_fee, distance_km)
  values (_order_id, v_driver, 'offered', now() + make_interval(secs => v_timeout), o.driver_earning,
          round((extensions.st_distance(st.location, o.delivery_location) / 1000.0)::numeric, 2))
  returning id into v_delivery;
  return v_delivery;
end;
$$;

-- Order becomes ready → dispatch. Order cancelled/rejected → cancel live deliveries.
create or replace function public.on_order_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'ready' and new.delivery_mode = 'platform' then
    perform public.dispatch_order(new.id);
  elsif new.status in ('cancelled', 'rejected') then
    update public.deliveries
       set status = 'cancelled', responded_at = coalesce(responded_at, now())
     where order_id = new.id and status in ('offered', 'accepted', 'at_pickup');
  end if;
  return new;
end;
$$;
create trigger trg_order_status_change after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function public.on_order_status_change();

-- Delivery progress drives the order status and the driver's availability.
create or replace function public.on_delivery_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'accepted' then
    update public.drivers set availability = 'busy' where id = new.driver_id;

  elsif new.status = 'picked_up' then
    if not exists (select 1 from public.orders where id = new.order_id and status = 'ready') then
      raise exception 'order_not_ready';
    end if;
    update public.orders set status = 'picked_up' where id = new.order_id;

  elsif new.status = 'delivered' then
    update public.orders set status = 'delivered' where id = new.order_id and status = 'picked_up';
    update public.drivers set availability = 'online' where id = new.driver_id and availability = 'busy';

  elsif new.status = 'cancelled' and old.status in ('accepted', 'at_pickup', 'picked_up') then
    update public.drivers set availability = 'online' where id = new.driver_id and availability = 'busy';

  elsif new.status in ('rejected', 'expired') then
    perform public.dispatch_order(new.order_id);
  end if;
  return new;
end;
$$;
create trigger trg_delivery_status_change after update of status on public.deliveries
  for each row when (old.status is distinct from new.status)
  execute function public.on_delivery_status_change();

-- ───────────── Driver answers an offer ─────────────
-- Returns: accepted | rejected | expired | busy
create or replace function public.driver_respond(_delivery_id uuid, _accept boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); d public.deliveries;
begin
  select * into d from public.deliveries where id = _delivery_id and driver_id = v_uid for update;
  if not found then raise exception 'offer_not_found'; end if;
  if d.status <> 'offered' then raise exception 'offer_not_open'; end if;

  if d.expires_at <= now() then
    update public.deliveries set status = 'expired', responded_at = now() where id = d.id;
    return 'expired';
  end if;

  if not _accept then
    update public.deliveries set status = 'rejected', responded_at = now() where id = d.id;
    return 'rejected';
  end if;

  if exists (select 1 from public.deliveries
             where driver_id = v_uid and status in ('accepted', 'at_pickup', 'picked_up')) then
    return 'busy';
  end if;

  update public.deliveries set status = 'accepted', responded_at = now() where id = d.id;
  return 'accepted';
end;
$$;

-- ───────────── Housekeeping: expire silent offers and retry unassigned orders ─────────────
-- Server-side only (not callable by clients). Schedule it every minute — see the note at the bottom.
create or replace function public.expire_and_redispatch()
returns int language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select id from public.deliveries
           where status = 'offered' and expires_at <= now() for update skip locked
  loop
    update public.deliveries set status = 'expired', responded_at = now() where id = r.id;
    n := n + 1;
  end loop;

  for r in
    select o.id from public.orders o
    where o.delivery_mode = 'platform' and o.status = 'ready'
      and not exists (select 1 from public.deliveries d
                      where d.order_id = o.id and d.status in ('offered', 'accepted', 'at_pickup', 'picked_up'))
  loop
    perform public.dispatch_order(r.id);
  end loop;
  return n;
end;
$$;

-- ───────────── Read models for the driver app (privacy-aware) ─────────────
-- Offers show the store and the money, never the customer's identity.
create or replace function public.driver_pending_offers()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'delivery_id', d.id,
    'expires_at', d.expires_at,
    'driver_fee', d.driver_fee,
    'trip_km', d.distance_km,
    'pickup_km', case when dr.current_location is null then null
                      else round((extensions.st_distance(dr.current_location, s.location) / 1000.0)::numeric, 2) end,
    'store_name_fr', s.name_fr, 'store_name_ar', s.name_ar, 'store_address', s.address_line,
    'cash_total', case when o.payment_method = 'cod' then o.total else 0 end
  ) order by d.offered_at), '[]'::jsonb)
  from public.deliveries d
  join public.orders o on o.id = d.order_id
  join public.stores s on s.id = o.store_id
  join public.drivers dr on dr.id = d.driver_id
  where d.driver_id = auth.uid() and d.status = 'offered' and d.expires_at > now();
$$;

-- Full details only after the driver has accepted.
create or replace function public.driver_active_delivery()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'delivery_id', d.id, 'status', d.status, 'order_id', o.id, 'order_number', o.order_number,
    'order_status', o.status, 'driver_fee', d.driver_fee,
    'cash_total', case when o.payment_method = 'cod' then o.total else 0 end,
    'store_name_fr', s.name_fr, 'store_name_ar', s.name_ar, 'store_phone', s.phone,
    'store_address', s.address_line, 'store_lat', s.lat, 'store_lng', s.lng,
    'customer_name', o.customer_name, 'customer_phone', o.customer_phone,
    'customer_address', o.delivery_address, 'customer_note', o.customer_note,
    'customer_lat', extensions.st_y(o.delivery_location::extensions.geometry),
    'customer_lng', extensions.st_x(o.delivery_location::extensions.geometry)
  )
  from public.deliveries d
  join public.orders o on o.id = d.order_id
  join public.stores s on s.id = o.store_id
  where d.driver_id = auth.uid() and d.status in ('accepted', 'at_pickup', 'picked_up')
  order by d.offered_at desc
  limit 1;
$$;

create or replace function public.driver_earnings(_days int default 7)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_days int := least(greatest(coalesce(_days, 7), 1), 366);
  v_from timestamptz; res jsonb;
begin
  if not exists (select 1 from public.drivers where id = v_uid) then raise exception 'not_a_driver'; end if;
  v_from := (date_trunc('day', now() at time zone 'Africa/Tunis') - make_interval(days => v_days - 1))
            at time zone 'Africa/Tunis';

  select jsonb_build_object(
    'deliveries',     count(*),
    'earnings',       coalesce(sum(d.driver_fee), 0),
    'cash_collected', coalesce(sum(o.total) filter (where o.payment_method = 'cod'), 0),
    'km',             coalesce(sum(d.distance_km), 0)
  ) into res
  from public.deliveries d join public.orders o on o.id = d.order_id
  where d.driver_id = v_uid and d.status = 'delivered' and d.delivered_at >= v_from;

  return res || jsonb_build_object(
    'daily', coalesce((
      select jsonb_agg(x order by x.day) from (
        select (d.delivered_at at time zone 'Africa/Tunis')::date as day,
               count(*) as deliveries, coalesce(sum(d.driver_fee), 0) as earnings
        from public.deliveries d
        where d.driver_id = v_uid and d.status = 'delivered' and d.delivered_at >= v_from
        group by 1) x), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(y order by y.delivered_at desc) from (
        select d.delivered_at, o.order_number, d.driver_fee, o.payment_method, o.total,
               s.name_fr, s.name_ar
        from public.deliveries d
        join public.orders o on o.id = d.order_id
        join public.stores s on s.id = o.store_id
        where d.driver_id = v_uid and d.status = 'delivered'
        order by d.delivered_at desc limit 20) y), '[]'::jsonb));
end;
$$;

-- ───────────── Who may call what ─────────────
revoke all on function public.dispatch_order(uuid) from public, anon, authenticated;
revoke all on function public.expire_and_redispatch() from public, anon, authenticated;
revoke all on function public.driver_respond(uuid, boolean) from public, anon;
revoke all on function public.driver_pending_offers() from public, anon;
revoke all on function public.driver_active_delivery() from public, anon;
revoke all on function public.driver_earnings(int) from public, anon;
grant execute on function public.driver_respond(uuid, boolean) to authenticated;
grant execute on function public.driver_pending_offers() to authenticated;
grant execute on function public.driver_active_delivery() to authenticated;
grant execute on function public.driver_earnings(int) to authenticated;

-- ───────────── OPTIONAL but recommended: run housekeeping every minute (free) ─────────────
-- 1) Supabase Dashboard > Database > Extensions > enable "pg_cron"
-- 2) Then run:
--    select cron.schedule('expire-offers', '* * * * *', $$select public.expire_and_redispatch()$$);
-- To remove it later:  select cron.unschedule('expire-offers');
