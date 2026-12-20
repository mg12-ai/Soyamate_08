-- PipeConnect v1: roles, catalogue with variants, orders, audit trail.
-- Money is integer paise. Nothing is hard-deleted (use active flags).

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'vendor' check (role in ('admin','vendor')),
  name text not null,
  phone text,
  gstin text,
  approved boolean not null default false,   -- admin approves vendors manually
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pipe_type text not null check (pipe_type in
    ('UPVC','CPVC','SWR','AGRICULTURE','ELECTRICAL','SINK','TAP_FITTING')),
  hsn_code text,
  active boolean not null default true
);

create table variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products,
  sku text not null unique,
  size_mm numeric not null,
  pressure_class text,                        -- e.g. 'SCH 40', '6 kgf'
  price_paise bigint not null check (price_paise >= 0),
  stock int not null default 0 check (stock >= 0),
  gst_percent numeric not null default 18,
  active boolean not null default true
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references profiles,
  status text not null default 'placed'
    check (status in ('placed','confirmed','dispatched','delivered','cancelled')),
  total_paise bigint not null,
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders,
  variant_id uuid not null references variants,
  qty int not null check (qty > 0),
  unit_price_paise bigint not null            -- price snapshot at order time
);

create table order_events (
  id bigserial primary key,
  order_id uuid not null references orders,
  actor uuid references profiles,
  event text not null,
  created_at timestamptz not null default now()
);

-- helpers
create function is_admin() returns boolean language sql stable security definer as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create function is_approved_vendor() returns boolean language sql stable security definer as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'vendor' and approved) $$;

-- RLS
alter table profiles    enable row level security;
alter table products    enable row level security;
alter table variants    enable row level security;
alter table orders      enable row level security;
alter table order_items enable row level security;
alter table order_events enable row level security;

create policy "own profile or admin" on profiles for select
  using (id = auth.uid() or is_admin());
create policy "admin manages profiles" on profiles for update using (is_admin());

create policy "catalogue read" on products for select
  using (is_admin() or (is_approved_vendor() and active));
create policy "catalogue admin write" on products for all
  using (is_admin()) with check (is_admin());

create policy "variants read" on variants for select
  using (is_admin() or (is_approved_vendor() and active));
create policy "variants admin write" on variants for all
  using (is_admin()) with check (is_admin());

create policy "orders read" on orders for select
  using (vendor_id = auth.uid() or is_admin());
create policy "items read" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id
         and (o.vendor_id = auth.uid() or is_admin())));
create policy "events read" on order_events for select
  using (exists (select 1 from orders o where o.id = order_id
         and (o.vendor_id = auth.uid() or is_admin())));
-- No insert/update policies on orders/items/events: writes go through RPCs below.

-- place_order: items = [{"variant_id": "...", "qty": 10}, ...]
create function place_order(items jsonb) returns uuid
language plpgsql security definer as $$
declare
  oid uuid; it jsonb; v variants; total bigint := 0;
begin
  if not is_approved_vendor() then raise exception 'vendor not approved'; end if;
  insert into orders (vendor_id, total_paise) values (auth.uid(), 0) returning id into oid;
  for it in select * from jsonb_array_elements(items) loop
    select * into v from variants
      where id = (it->>'variant_id')::uuid and active for update;
    if not found then raise exception 'unknown variant'; end if;
    if v.stock < (it->>'qty')::int then raise exception 'insufficient stock for %', v.sku; end if;
    update variants set stock = stock - (it->>'qty')::int where id = v.id;
    insert into order_items (order_id, variant_id, qty, unit_price_paise)
      values (oid, v.id, (it->>'qty')::int, v.price_paise);
    total := total + v.price_paise * (it->>'qty')::int;
  end loop;
  update orders set total_paise = total where id = oid;
  insert into order_events (order_id, actor, event) values (oid, auth.uid(), 'placed');
  return oid;
end $$;

-- set_order_status: admin only, enforces the lifecycle
create function set_order_status(oid uuid, new_status text) returns void
language plpgsql security definer as $$
declare cur text;
begin
  if not is_admin() then raise exception 'admin only'; end if;
  select status into cur from orders where id = oid for update;
  if not ((cur='placed' and new_status in ('confirmed','cancelled'))
       or (cur='confirmed' and new_status in ('dispatched','cancelled'))
       or (cur='dispatched' and new_status = 'delivered')) then
    raise exception 'invalid transition % -> %', cur, new_status;
  end if;
  update orders set status = new_status where id = oid;
  insert into order_events (order_id, actor, event) values (oid, auth.uid(), new_status);
end $$;

-- Sample data
insert into products (name, pipe_type, hsn_code) values
  ('UPVC Pressure Pipe', 'UPVC', '3917'),
  ('CPVC Hot & Cold Pipe', 'CPVC', '3917');
insert into variants (product_id, sku, size_mm, pressure_class, price_paise, stock)
select id, 'UPVC-25-SCH40', 25, 'SCH 40', 18500, 500 from products where name like 'UPVC%'
union all
select id, 'UPVC-50-SCH40', 50, 'SCH 40', 52000, 300 from products where name like 'UPVC%'
union all
select id, 'CPVC-20-SDR11', 20, 'SDR 11', 24000, 400 from products where name like 'CPVC%';
