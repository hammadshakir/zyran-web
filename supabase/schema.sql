-- =====================================================================
--  ZYRAN FRAGRANCES — Supabase schema
--  Run this whole file once in: Supabase Dashboard → SQL Editor → New query
--  It is safe to re-run (idempotent)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. PROFILES  (one row per auth user, holds the role)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  phone       text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

-- Admin check used by every policy below
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Create a profile automatically on sign-up.
-- zyranfragnance@gmail.com becomes the ONLY admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when lower(new.email) = 'zyranfragnance@gmail.com' then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Stop customers from promoting themselves or changing their email row
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- auth.role() is null when run from the SQL editor / service role
  if auth.role() in ('authenticated', 'anon') and not public.is_admin() then
    new.role  := old.role;
    new.email := old.email;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- 2. PRODUCTS
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  slug              text not null unique,
  tagline           text,
  description       text,
  category          text not null default 'Oriental',       -- scent family
  concentration     text not null default 'Eau de Parfum',
  gender            text not null default 'Unisex' check (gender in ('Men', 'Women', 'Unisex')),
  size_ml           integer not null default 50 check (size_ml > 0),
  price             numeric(10, 2) not null check (price >= 0),
  compare_at_price  numeric(10, 2) check (compare_at_price is null or compare_at_price >= 0),
  stock             integer not null default 0 check (stock >= 0),
  top_notes         text[] not null default '{}',
  heart_notes       text[] not null default '{}',
  base_notes        text[] not null default '{}',
  image_url         text,
  accent            text not null default '#c9a96e',          -- bottle tint when no image
  is_featured       boolean not null default false,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists products_active_idx   on public.products (is_active, created_at desc);
create index if not exists products_category_idx on public.products (category);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. ORDERS + ORDER ITEMS
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique
                  default ('IZ-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 5))),
  user_id         uuid references auth.users (id) on delete set null,
  customer_name   text not null,
  email           text,
  phone           text not null,
  address         text not null,
  city            text not null,
  postal_code     text,
  notes           text,
  subtotal        numeric(10, 2) not null default 0,
  shipping_fee    numeric(10, 2) not null default 0,
  total           numeric(10, 2) not null default 0,
  status          text not null default 'pending'
                  check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method  text not null default 'cod',
  payment_status  text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists orders_user_idx    on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx  on public.orders (status, created_at desc);

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  product_name  text not null,
  image_url     text,
  accent        text,
  size_ml       integer,
  unit_price    numeric(10, 2) not null,
  quantity      integer not null check (quantity > 0),
  line_total    numeric(10, 2) not null
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- Put stock back when an order is cancelled (and take it again if un-cancelled)
create or replace function public.restock_on_cancel()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p
       set stock = p.stock + oi.quantity
      from public.order_items oi
     where oi.order_id = new.id and oi.product_id = p.id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    update public.products p
       set stock = greatest(p.stock - oi.quantity, 0)
      from public.order_items oi
     where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_restock on public.orders;
create trigger orders_restock
  after update of status on public.orders
  for each row execute function public.restock_on_cancel();

-- ---------------------------------------------------------------------
-- 4. PLACE ORDER  (prices + stock are checked on the server, never trusted from the browser)
--    Shipping: Rs 250, free when subtotal >= Rs 5,000  (keep in sync with src/lib/config.js)
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_items jsonb, p_customer jsonb)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_email     text;
  v_order     public.orders;
  v_item      jsonb;
  v_product   public.products;
  v_qty       integer;
  v_subtotal  numeric := 0;
  v_shipping  numeric;
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty';
  end if;

  if coalesce(trim(p_customer ->> 'customer_name'), '') = ''
     or coalesce(trim(p_customer ->> 'phone'), '') = ''
     or coalesce(trim(p_customer ->> 'address'), '') = ''
     or coalesce(trim(p_customer ->> 'city'), '') = '' then
    raise exception 'Please fill in your name, phone, address and city';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.orders (user_id, customer_name, email, phone, address, city, postal_code, notes)
  values (
    v_uid,
    left(trim(p_customer ->> 'customer_name'), 120),
    v_email,
    left(trim(p_customer ->> 'phone'), 30),
    left(trim(p_customer ->> 'address'), 500),
    left(trim(p_customer ->> 'city'), 80),
    nullif(left(trim(coalesce(p_customer ->> 'postal_code', '')), 20), ''),
    nullif(left(trim(coalesce(p_customer ->> 'notes', '')), 500), '')
  )
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid quantity in cart';
    end if;

    select * into v_product
      from public.products
     where id = (v_item ->> 'product_id')::uuid and is_active
     for update;

    if not found then
      raise exception 'A product in your cart is no longer available';
    end if;

    if v_product.stock < v_qty then
      raise exception 'Only % left of %', v_product.stock, v_product.name;
    end if;

    update public.products set stock = stock - v_qty where id = v_product.id;

    insert into public.order_items
      (order_id, product_id, product_name, image_url, accent, size_ml, unit_price, quantity, line_total)
    values
      (v_order.id, v_product.id, v_product.name, v_product.image_url, v_product.accent,
       v_product.size_ml, v_product.price, v_qty, v_product.price * v_qty);

    v_subtotal := v_subtotal + v_product.price * v_qty;
  end loop;

  v_shipping := case when v_subtotal >= 5000 then 0 else 250 end;

  update public.orders
     set subtotal = v_subtotal, shipping_fee = v_shipping, total = v_subtotal + v_shipping
   where id = v_order.id
  returning * into v_order;

  return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number, 'total', v_order.total);
end;
$$;

revoke all on function public.place_order(jsonb, jsonb) from public, anon;
grant execute on function public.place_order(jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 5. ADMIN DASHBOARD STATS
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_today timestamptz := (date_trunc('day', now() at time zone 'Asia/Karachi')) at time zone 'Asia/Karachi';
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  return jsonb_build_object(
    'total_orders',    (select count(*) from public.orders),
    'revenue',         (select coalesce(sum(total), 0) from public.orders where status <> 'cancelled'),
    'paid_revenue',    (select coalesce(sum(total), 0) from public.orders where payment_status = 'paid'),
    'today_orders',    (select count(*) from public.orders where created_at >= v_today),
    'today_revenue',   (select coalesce(sum(total), 0) from public.orders where created_at >= v_today and status <> 'cancelled'),
    'by_status',       (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb)
                          from (select status, count(*) c from public.orders group by status) s),
    'total_products',  (select count(*) from public.products),
    'active_products', (select count(*) from public.products where is_active),
    'low_stock',       (select count(*) from public.products where is_active and stock <= 5),
    'customers',       (select count(*) from public.profiles where role = 'customer')
  );
end;
$$;

revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ---------------------------------------------------------------------
-- 6a. TABLE PRIVILEGES
--     New Supabase projects no longer grant table access to the API roles
--     automatically. Without these grants every request fails with
--     "permission denied for table ..." and the store shows no products.
--     Row Level Security below still decides WHICH rows each user can touch.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select                         on public.products    to anon, authenticated;
grant insert, update, delete         on public.products    to authenticated;
grant select, update                 on public.profiles    to authenticated;
grant select, update, delete         on public.orders      to authenticated;
grant select                         on public.order_items to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles
drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: update own or admin" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- products
drop policy if exists "products: public read active" on public.products;
create policy "products: public read active" on public.products
  for select using (is_active or public.is_admin());

drop policy if exists "products: admin insert" on public.products;
create policy "products: admin insert" on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists "products: admin update" on public.products;
create policy "products: admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products: admin delete" on public.products;
create policy "products: admin delete" on public.products
  for delete to authenticated using (public.is_admin());

-- orders (customers create orders only through place_order())
drop policy if exists "orders: read own or admin" on public.orders;
create policy "orders: read own or admin" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders: admin update" on public.orders;
create policy "orders: admin update" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders: admin delete" on public.orders;
create policy "orders: admin delete" on public.orders
  for delete to authenticated using (public.is_admin());

-- order items
drop policy if exists "order_items: read own or admin" on public.order_items;
create policy "order_items: read own or admin" on public.order_items
  for select to authenticated using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------
-- 7. STORAGE  (public bucket for product images, only admin can write)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = true;

drop policy if exists "product-images: public read" on storage.objects;
create policy "product-images: public read" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "product-images: admin insert" on storage.objects;
create policy "product-images: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product-images: admin update" on storage.objects;
create policy "product-images: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product-images: admin delete" on storage.objects;
create policy "product-images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- 8. If zyranfragnance@gmail.com signed up BEFORE this script ran, make it admin:
-- ---------------------------------------------------------------------
insert into public.profiles (id, email, role)
select id, email, 'admin' from auth.users where lower(email) = 'zyranfragnance@gmail.com'
on conflict (id) do update set role = 'admin';

-- Only zyranfragnance@gmail.com stays admin; any older admin becomes a customer.
-- (Skipped until that account exists, so the store is never left without an admin.)
update public.profiles set role = 'customer'
 where role = 'admin' and lower(email) <> 'zyranfragnance@gmail.com'
   and exists (select 1 from public.profiles where role = 'admin' and lower(email) = 'zyranfragnance@gmail.com');

-- ---------------------------------------------------------------------
-- 9. Realtime: admin dashboard refreshes when a new order arrives
-- ---------------------------------------------------------------------
-- full row images so customers' browsers can tell when the status actually changed
alter table public.orders replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object or undefined_object then null;
end $$;
